import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  MessageCircle,
  MessageSquarePlus,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/api";
import {
  COACH_PROMPT_SUGGESTIONS,
  generateConversationId,
  loadConversationId,
  mergePendingExchange,
  storeConversationId,
  type PendingExchange,
} from "@/lib/aiCoach";
import { chatKeys, useChatHistory, useClearChat, useSendChatMessage } from "@/hooks/useAiCoach";
import { Badge, Button, Card, EmptyState, Modal, Skeleton } from "@/components/ui";
import { PageActions } from "@/components/layout/PageActions";
import { AiCoachRail } from "@/components/ai/AiCoachRail";
import { ChatBubble, ChatTypingIndicator } from "@/components/ai/ChatBubble";
import { ChatComposer, type ChatSendNotice } from "@/components/ai/ChatComposer";
import type { ChatHistory } from "@/types/api";

interface PendingSend extends PendingExchange {
  /** All-time stored-message count when the send began; used to know when a refetch caught up. */
  baselineCount: number;
}

export default function AiCoach() {
  const [conversationId, setConversationId] = useState<string>(() => loadConversationId());
  const historyQuery = useChatHistory(conversationId);
  const sendMutation = useSendChatMessage();
  const clearMutation = useClearChat();
  const queryClient = useQueryClient();

  const [draft, setDraft] = useState("");
  const [outgoing, setOutgoing] = useState<PendingSend | null>(null);
  const [sendNotice, setSendNotice] = useState<ChatSendNotice | null>(null);
  const [clearOpen, setClearOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);
  const initialScrollRef = useRef(false);

  const isSending = sendMutation.isPending;
  const isClearing = clearMutation.isPending;

  const historyMessages = historyQuery.data?.messages ?? [];
  const renderedMessages = mergePendingExchange(historyMessages, outgoing);
  const savedCount = historyQuery.data?.message_count ?? 0;
  const canClear = (historyQuery.data?.messages.length ?? 0) > 0 || outgoing !== null;

  // Once the authoritative GET includes the complete exchange (user + reply),
  // drop the optimistic pair so the transcript is driven only by server state.
  useEffect(() => {
    if (!outgoing || !historyQuery.data) return;
    if (historyQuery.data.message_count >= outgoing.baselineCount + 2) {
      setOutgoing(null);
    }
  }, [historyQuery.data, outgoing]);

  useEffect(() => {
    initialScrollRef.current = false;
    nearBottomRef.current = true;
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [conversationId]);

  // Auto-scroll to the newest message, but only when the reader is already near
  // the bottom (or on the first paint) so it never fights manual scrolling.
  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    if (initialScrollRef.current && !nearBottomRef.current) return;

    const behavior: ScrollBehavior = initialScrollRef.current ? "smooth" : "auto";
    const frame = window.requestAnimationFrame(() => {
      element.scrollTo({ top: element.scrollHeight, behavior });
      initialScrollRef.current = true;
      nearBottomRef.current = true;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [renderedMessages.length, isSending, historyQuery.isPending, conversationId]);

  const handleScroll = () => {
    const element = scrollRef.current;
    if (!element) return;
    nearBottomRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 140;
  };

  const handleSend = () => {
    const message = draft.trim();
    if (!message || isSending || isClearing) return;

    const baselineCount = historyQuery.data?.message_count ?? 0;
    setOutgoing({
      user: { role: "user", content: message, created_at: new Date().toISOString() },
      assistant: null,
      baselineCount,
    });
    setDraft("");
    setSendNotice(null);

    sendMutation.mutate(
      { message, conversation_id: conversationId },
      {
        onSuccess: (result) => {
          const reply = result.result.trim();
          setOutgoing((current) =>
            current
              ? {
                  ...current,
                  assistant: reply
                    ? { role: "assistant", content: reply, created_at: result.updated_at }
                    : null,
                }
              : current,
          );
          if (!reply) {
            setSendNotice({
              message: "The coach's reply came back empty. Try asking again.",
              restored: false,
            });
          }
        },
        onError: (error) => {
          setOutgoing(null);
          setSendNotice({
            message: getErrorMessage(error, "Your message didn't send. Please try again."),
            restored: true,
          });
          // Never lose what the user typed: restore it unless they've already
          // started a different message while the request was in flight.
          setDraft((current) => (current.trim().length > 0 ? current : message));
          window.setTimeout(() => textareaRef.current?.focus(), 60);
        },
      },
    );
  };

  const startNewChat = () => {
    if (isSending || isClearing) return;
    const previous = conversationId;
    const next = storeConversationId(generateConversationId());

    setConversationId(next);
    setOutgoing(null);
    setSendNotice(null);
    setDraft("");
    setClearOpen(false);
    queryClient.removeQueries({ queryKey: chatKeys.history(previous) });
    toast.success("New conversation started", {
      description: "A clean thread, ready when you are.",
    });
    window.setTimeout(() => textareaRef.current?.focus(), 80);
  };

  const confirmClear = () => {
    if (!canClear || isSending || isClearing) return;

    clearMutation.mutate(conversationId, {
      onSuccess: (result) => {
        if (!result.deleted) return;
        setClearOpen(false);
        setOutgoing(null);
        setSendNotice(null);
        setDraft("");
        // DELETE already confirmed the clear; show it immediately instead of
        // racing an eventually-consistent GET that could briefly return the
        // messages again. A later mount restores from GET /ai/chat.
        queryClient.setQueryData<ChatHistory>(chatKeys.history(conversationId), {
          conversation_id: conversationId,
          summary: "",
          message_count: 0,
          updated_at: null,
          messages: [],
        });
        window.setTimeout(() => textareaRef.current?.focus(), 80);
      },
    });
  };

  const useSuggestion = (message: string) => {
    setDraft(message);
    setSendNotice(null);
    window.setTimeout(() => textareaRef.current?.focus(), 30);
  };

  return (
    <>
      <PageActions>
        <Button
          icon={<MessageSquarePlus />}
          aria-label="Start a new chat"
          onClick={startNewChat}
          disabled={isSending || isClearing}
          className="h-10 px-3 sm:h-11 sm:px-4"
        >
          <span className="hidden sm:inline">New chat</span>
        </Button>
      </PageActions>

      <div className="space-y-5 sm:space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">
              A little guidance, whenever you need it
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              Ask about training, food, sleep, or staying consistent. Your coach keeps the thread.
            </p>
          </div>
          {historyQuery.isSuccess ? (
            <Badge tone="primary" icon={<MessageCircle />} className="self-start xl:mt-0.5">
              {savedCount > 0 ? `${savedCount} messages saved` : "New conversation"}
            </Badge>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px] xl:items-start xl:gap-5">
          <Card className="flex min-h-[560px] flex-col overflow-hidden lg:min-h-[640px]">
            <div className="ai-gradient px-5 py-5 text-white sm:px-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3.5">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                    <Sparkles className="h-[21px] w-[21px]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.15em] text-white/65">
                      AI Coach
                    </p>
                    <h3 className="mt-1 text-[20px] font-bold leading-snug tracking-[-0.01em] text-white">
                      Talk it through
                    </h3>
                    <p className="mt-1 text-[12px] leading-relaxed text-white/75">
                      This conversation is saved and picked up where you left off.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setClearOpen(true)}
                  disabled={!canClear || isSending || isClearing}
                  title={canClear ? "Clear this conversation" : "Nothing to clear yet"}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[10px] border border-white/15 bg-white/10 px-3 text-[12px] font-semibold text-white transition-colors",
                    "hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/25",
                    "disabled:cursor-not-allowed disabled:opacity-40",
                  )}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Clear chat
                </button>
              </div>
            </div>

            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="min-h-[300px] flex-1 overflow-y-auto bg-[#F8FAF9] px-4 py-5 sm:px-6"
              style={{ maxHeight: "62vh" }}
            >
              {historyQuery.isPending ? (
                <div className="space-y-5" role="status" aria-label="Loading conversation">
                  <div className="flex gap-2.5">
                    <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                    <div className="w-3/5 space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-16 w-full rounded-2xl" />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="w-1/2 space-y-2">
                      <Skeleton className="ml-auto h-4 w-10" />
                      <Skeleton className="h-12 w-full rounded-2xl" />
                    </div>
                  </div>
                  <div className="flex gap-2.5">
                    <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                    <div className="w-2/3 space-y-2">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-24 w-full rounded-2xl" />
                    </div>
                  </div>
                </div>
              ) : historyQuery.isError ? (
                <EmptyState
                  icon={<AlertCircle />}
                  title="Couldn't load this conversation"
                  description={getErrorMessage(
                    historyQuery.error,
                    "Your saved messages couldn't be restored right now.",
                  )}
                  action={
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<RotateCcw />}
                      onClick={() => void historyQuery.refetch()}
                    >
                      Try again
                    </Button>
                  }
                  className="min-h-[320px] py-10"
                />
              ) : renderedMessages.length === 0 && !isSending ? (
                <div className="flex min-h-[320px] flex-col items-center justify-center px-1 py-8 text-center">
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-white text-primary shadow-soft">
                    <Sparkles className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h4 className="mt-4 text-[17px] font-semibold leading-snug text-ink">
                    Your coach is ready when you are.
                  </h4>
                  <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-muted">
                    Start with what&apos;s on your mind — sleep, training, food, or motivation. Not
                    sure where to begin? Pick a starter.
                  </p>

                  <div className="mt-5 grid w-full max-w-lg grid-cols-1 gap-2 sm:grid-cols-2">
                    {COACH_PROMPT_SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion.label}
                        type="button"
                        onClick={() => useSuggestion(suggestion.message)}
                        className="group flex items-center justify-between gap-2 rounded-xl border border-line bg-white px-3.5 py-2.5 text-left text-[12.5px] font-medium text-body transition-colors hover:border-primary/30 hover:bg-primary-soft/40 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
                      >
                        <span>{suggestion.label}</span>
                        <Plus
                          className="h-3.5 w-3.5 shrink-0 text-muted transition-colors group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>

                  <p className="mt-4 text-[11px] leading-relaxed text-muted">
                    Nothing is sent until you press Send. AI can make mistakes — not medical advice.
                  </p>
                </div>
              ) : (
                <div
                  role="log"
                  aria-live="polite"
                  aria-relevant="additions"
                  aria-label="Conversation with AI Coach"
                  className="space-y-5"
                >
                  {renderedMessages.map((message, index) => (
                    <ChatBubble
                      key={`${message.role}-${message.created_at}-${index}`}
                      role={message.role}
                      content={message.content}
                      createdAt={message.created_at}
                      pending={Boolean(outgoing && message === outgoing.user)}
                    />
                  ))}
                  {isSending ? <ChatTypingIndicator /> : null}
                </div>
              )}
            </div>

            <ChatComposer
              value={draft}
              onChange={setDraft}
              onSend={handleSend}
              pending={isSending}
              disabled={isClearing}
              error={sendNotice}
              textareaRef={textareaRef}
            />
          </Card>

          <AiCoachRail />
        </div>
      </div>

      <Modal
        open={clearOpen}
        onClose={() => {
          if (!isClearing) setClearOpen(false);
        }}
        title="Clear this conversation?"
        description="This removes every saved message and the rolling summary for this thread."
        footer={
          <>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setClearOpen(false)}
              disabled={isClearing}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              icon={<Trash2 />}
              onClick={confirmClear}
              loading={isClearing}
              loadingText="Clearing…"
            >
              Clear chat
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-[13px] leading-relaxed text-body">
            Your coach will start fresh the next time you write. This can&apos;t be undone.
          </p>
          <div className="flex items-start gap-2 rounded-xl border border-[#F3D9D9] bg-accent-red-soft px-3.5 py-3 text-[12px] leading-relaxed text-[#9C3E3E]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent-red" aria-hidden="true" />
            <span>
              This reuses the same saved thread, so a reload won&apos;t bring the cleared messages
              back.
            </span>
          </div>
        </div>
      </Modal>
    </>
  );
}

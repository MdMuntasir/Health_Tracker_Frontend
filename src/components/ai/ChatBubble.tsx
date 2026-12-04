import { Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatChatTimestamp } from "@/lib/aiCoach";
import { MarkdownContent } from "@/components/ai/MarkdownContent";
import type { ChatRole } from "@/types/api";

export interface ChatBubbleProps {
  role: ChatRole;
  content: string;
  /** Backend `created_at` (UTC ISO) or the local optimistic send time. */
  createdAt?: string | null;
  /** True while an optimistic user message is still awaiting the server. */
  pending?: boolean;
}

const ROLE_LABEL: Record<ChatRole, string> = {
  user: "You",
  assistant: "AI Coach",
};

export function ChatBubble({ role, content, createdAt, pending = false }: ChatBubbleProps) {
  const isUser = role === "user";
  const timestamp = formatChatTimestamp(createdAt);

  return (
    <div className={cn("flex w-full gap-2.5", isUser ? "justify-end" : "justify-start")}>
      {!isUser ? (
        <span
          className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"
          aria-hidden="true"
        >
          <Sparkles className="h-4 w-4" />
        </span>
      ) : null}

      <div className={cn("min-w-0", isUser ? "max-w-[88%] sm:max-w-[78%]" : "max-w-[90%] sm:max-w-[82%]")}>
        <div
          className={cn(
            "px-4 py-3",
            isUser
              ? "rounded-2xl rounded-br-md bg-primary text-white shadow-sm"
              : "rounded-2xl rounded-bl-md border border-line bg-white shadow-[0_1px_2px_rgba(18,48,40,0.03)]",
          )}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed">{content}</p>
          ) : (
            <MarkdownContent content={content} className="min-w-0" />
          )}
        </div>

        <div
          className={cn(
            "mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 px-1 text-[10.5px] text-muted",
            isUser && "justify-end",
          )}
        >
          <span className="font-medium text-[#7C8E96]">{ROLE_LABEL[role]}</span>
          {pending ? (
            <span>· sending…</span>
          ) : timestamp ? (
            <>
              <span aria-hidden="true">·</span>
              <time dateTime={timestamp.dateTime}>{timestamp.label}</time>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Three-dot assistant typing bubble used while POST /ai/chat is in flight. */
export function ChatTypingIndicator() {
  return (
    <div className="flex w-full gap-2.5">
      <span
        className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"
        aria-hidden="true"
      >
        <Sparkles className="h-4 w-4" />
      </span>

      <div className="min-w-0">
        <div className="inline-flex items-center rounded-2xl rounded-bl-md border border-line bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(18,48,40,0.03)]">
          <span className="sr-only">AI Coach is typing</span>
          <span className="flex items-center gap-1" aria-hidden="true">
            {[0, 1, 2].map((index) => (
              <span
                key={index}
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#A6B7B1]"
                style={{ animationDelay: `${index * 130}ms`, animationDuration: "900ms" }}
              />
            ))}
          </span>
        </div>
        <p className="mt-1 px-1 text-[10.5px] text-muted">Usually replies in 5–15 seconds</p>
      </div>
    </div>
  );
}

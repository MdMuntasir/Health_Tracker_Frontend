import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { aiApi, getErrorMessage } from "@/lib/api";
import { CHAT_HISTORY_LIMIT } from "@/lib/aiCoach";
import type { ChatSendPayload } from "@/types/api";

/**
 * Chat state lives on the server. We intentionally keep no durable cache:
 * `staleTime: 0` + `gcTime: 0` + `refetchOnMount: "always"` means every mount
 * restores the thread with `GET /ai/chat` instead of trusting query memory.
 */
export const chatKeys = {
  all: ["ai", "chat"] as const,
  history: (conversationId: string) => ["ai", "chat", conversationId] as const,
};

export function useChatHistory(conversationId: string) {
  return useQuery({
    queryKey: chatKeys.history(conversationId),
    queryFn: () => aiApi.chatHistory(conversationId, CHAT_HISTORY_LIMIT),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
    retry: 0,
    meta: { suppressErrorToast: true },
  });
}

/**
 * Sending is user-triggered and shares the API layer's 30s timeout. The page
 * owns the optimistic exchange; this hook reports failures and refreshes the
 * authoritative history once the server has stored both messages.
 */
export function useSendChatMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ChatSendPayload) => aiApi.chatSend(payload),
    onSuccess: (_result, payload) => {
      const key = chatKeys.history(payload.conversation_id);
      void queryClient.invalidateQueries({ queryKey: key });
      // DynamoDB reads can trail a write by a moment; a second refetch keeps the
      // optimistic exchange from lingering after the first GET.
      window.setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: key });
      }, 700);
    },
    onError: (error: unknown) => {
      toast.error("Message not sent", {
        description: getErrorMessage(error, "Your message didn't send. Please try again."),
      });
    },
  });
}

/**
 * `DELETE /ai/chat` returns `{ deleted: true }` (boolean), unlike the string-id
 * deletes elsewhere. The page clears its view only when the server confirms.
 */
export function useClearChat() {
  return useMutation({
    mutationFn: (conversationId: string) => aiApi.chatClear(conversationId),
    onSuccess: (result) => {
      if (result.deleted) {
        toast.success("Conversation cleared", {
          description: "Saved messages and the rolling summary were removed.",
        });
      } else {
        toast.error("Couldn't clear this conversation", {
          description: "The server didn't confirm the deletion. Please try again.",
        });
      }
    },
    onError: (error: unknown) => {
      toast.error("Couldn't clear this conversation", {
        description: getErrorMessage(error, "Please try again in a moment."),
      });
    },
  });
}

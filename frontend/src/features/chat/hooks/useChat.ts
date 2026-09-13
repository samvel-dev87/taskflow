import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { chatApi } from "../api/chat.api";
import type { ChatMessage } from "../types/chat.types";

export const MESSAGES_PAGE_SIZE = 15;

export type MessagesPage = {
  items: ChatMessage[];
  hasMore: boolean;
};

export function flattenMessages(data: InfiniteData<MessagesPage> | undefined): ChatMessage[] {
  if (!data?.pages.length) return [];
  // pages[0] = latest batch, pages[1+] = older batches — reverse before merge for chronological order
  return [...data.pages].reverse().flatMap((page) => page.items);
}

export function appendMessageToCache(
  prev: InfiniteData<MessagesPage>,
  message: ChatMessage,
): InfiniteData<MessagesPage> {
  const pages = [...prev.pages];
  const latestPage = pages[0]!;
  if (latestPage.items.some((item) => item.id === message.id)) return prev;
  pages[0] = { ...latestPage, items: [...latestPage.items, message] };
  return { ...prev, pages };
}

export function useConversations() {
  return useQuery({
    queryKey: ["chat", "conversations"],
    queryFn: () => chatApi.listConversations(),
  });
}

export function useChatUnreadCount() {
  return useQuery({
    queryKey: ["chat", "unread-count"],
    queryFn: () => chatApi.unreadCount(),
    refetchInterval: 30_000,
  });
}

export function useConversation(conversationId: string | null) {
  return useQuery({
    queryKey: ["chat", "conversations", conversationId],
    queryFn: () => chatApi.getConversation(conversationId!),
    enabled: Boolean(conversationId),
  });
}

export function useMessages(conversationId: string | null) {
  return useInfiniteQuery({
    queryKey: ["chat", "messages", conversationId],
    queryFn: ({ pageParam }) =>
      chatApi.listMessages(conversationId!, {
        cursor: pageParam,
        limit: MESSAGES_PAGE_SIZE,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasMore || lastPage.items.length === 0) return undefined;
      return lastPage.items[0]!.id;
    },
    enabled: Boolean(conversationId),
  });
}

export function useSendMessage(conversationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => chatApi.sendMessage(conversationId, content),
    onSuccess: (message) => {
      queryClient.setQueryData<InfiniteData<MessagesPage>>(["chat", "messages", conversationId], (prev) => {
        if (!prev?.pages.length) return prev;
        return appendMessageToCache(prev, message);
      });
      queryClient.invalidateQueries({ queryKey: ["chat", "conversations"] });
      queryClient.invalidateQueries({ queryKey: ["chat", "unread-count"] });
    },
  });
}

export function useMarkConversationRead(conversationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (messageId?: string) => chatApi.markRead(conversationId, messageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chat", "conversations"] });
      queryClient.invalidateQueries({ queryKey: ["chat", "unread-count"] });
    },
  });
}

export function useCreateConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: chatApi.createConversation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chat", "conversations"] });
    },
  });
}

export function useRtcConfig(enabled = true) {
  return useQuery({
    queryKey: ["chat", "rtc-config"],
    queryFn: () => chatApi.getRtcConfig(),
    staleTime: Infinity,
    enabled,
  });
}

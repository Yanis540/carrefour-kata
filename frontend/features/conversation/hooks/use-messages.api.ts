"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { api } from "@/features/auth/lib/api";
import type { MessageT, PaginationResultT, SuccessResponseT } from "@/types/api";

type MessagesResponse = SuccessResponseT<{
    messages: MessageT[];
    pagination: PaginationResultT;
}>;

const PAGE_SIZE = 30;

export const messagesKey = (conversationId?: string) => ["messages", conversationId] as const;

/**
 * The conversation history.
 *
 * The API returns the **newest** messages first — page 1 is what was just said — and each next
 * page walks further back in time. A chat window wants the opposite order on screen, so the
 * pages are flattened and reversed here: the component receives plain chronological messages
 * with the latest at the end, and never thinks about paging direction.
 */
export const useMessages = (conversationId?: string) => {
    const query = useInfiniteQuery({
        queryKey: messagesKey(conversationId),
        enabled: !!conversationId,
        initialPageParam: 1,
        queryFn: async ({ pageParam }) =>
            api<MessagesResponse>(
                `/api/conversations/${conversationId}/messages?page=${pageParam}&limit=${PAGE_SIZE}`
            ),
        getNextPageParam: (last) => {
            const { page, totalPages } = last.data.pagination;
            return page < totalPages ? page + 1 : undefined;
        },
    });

    const messages: MessageT[] = (query.data?.pages ?? [])
        .flatMap((page) => page.data.messages)
        .reverse();

    return {
        messages,
        total: query.data?.pages[0]?.data.pagination.total ?? 0,
        isLoading: query.isLoading,
        isError: query.isError,
        /** "Load older messages" — the next page is further back in history. */
        loadOlder: query.fetchNextPage,
        hasOlder: query.hasNextPage,
        isLoadingOlder: query.isFetchingNextPage,
    };
};

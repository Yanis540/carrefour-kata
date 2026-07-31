"use client";

import { useCallback } from "react";
import { useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { api } from "@/features/auth/lib/api";
import errorHandler from "@/util/error.handler";
import type { MessageT, PaginationResultT, SuccessResponseT } from "@/types/api";
import { CONVERSATIONS_KEY } from "./use-conversation.api";
import { messagesKey } from "./use-messages.api";

export type SendMessageResultT = {
    user_message: MessageT;
    system_message: MessageT;
};

type SendMessageResponse = SuccessResponseT<SendMessageResultT>;
type MessagesPage = SuccessResponseT<{ messages: MessageT[]; pagination: PaginationResultT }>;

/**
 * Send a message and get the bot's answer back in the same response.
 *
 * The answer is **not** re-fetched afterwards: `POST /messages` already returns both rows, so
 * `commit` writes them straight into the history cache. That matters beyond saving a request —
 * on a slow connection a follow-up GET would leave the optimistic bubble cleared and the real
 * rows not yet arrived, and the message the user just sent would visibly disappear for seconds.
 *
 * `commit` is separate from the mutation on purpose: `use-chat` calls it *after* the typing
 * indicator has had its minimum time, so the real rows appear, the optimistic bubble is dropped
 * and the indicator is hidden in a single render instead of three.
 */
export const useSendMessage = (conversationId?: string) => {
    const queryClient = useQueryClient();

    const mutation = useMutation({
        mutationKey: ["messages", conversationId, "send"],
        mutationFn: async (content: string) => {
            const response = await api<SendMessageResponse>(
                `/api/conversations/${conversationId}/messages`,
                { method: "POST", body: { content } }
            );
            return response.data;
        },
        onError: errorHandler,
    });

    const commit = useCallback(
        (result: SendMessageResultT) => {
            queryClient.setQueryData<InfiniteData<MessagesPage>>(
                messagesKey(conversationId),
                (previous) => {
                    // No cached history yet (the query never ran): fall back to a refetch so the
                    // view still converges rather than silently dropping the exchange.
                    if (!previous || previous.pages.length === 0) {
                        queryClient.invalidateQueries({ queryKey: messagesKey(conversationId) });
                        return previous;
                    }

                    const [newest, ...older] = previous.pages;
                    // Page 1 is newest-first, so the pair goes in front, system before user.
                    const messages = [
                        result.system_message,
                        result.user_message,
                        ...newest.data.messages,
                    ];
                    const total = newest.data.pagination.total + 2;

                    return {
                        ...previous,
                        pages: [
                            {
                                ...newest,
                                data: {
                                    messages,
                                    pagination: {
                                        ...newest.data.pagination,
                                        total,
                                        totalSelected: messages.length,
                                        totalPages: Math.max(
                                            1,
                                            Math.ceil(total / newest.data.pagination.limit)
                                        ),
                                    },
                                },
                            },
                            ...older,
                        ],
                    };
                }
            );

            // The conversation list is ordered by last activity.
            queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
        },
        [queryClient, conversationId]
    );

    return { ...mutation, commit };
};

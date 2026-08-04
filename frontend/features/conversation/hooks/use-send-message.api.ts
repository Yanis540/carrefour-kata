"use client";

import { useCallback } from "react";
import { useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { api } from "@/features/auth/lib/api";
import errorHandler from "@/util/error.handler";
import {
    prependExchange,
    type MessagesPageT,
    type SendMessageResultT,
} from "@/features/conversation/lib/history";
import type { SuccessResponseT } from "@/types/api";
import { CONVERSATIONS_KEY } from "./use-conversation.api";
import { messagesKey } from "./use-messages.api";

export type { SendMessageResultT };

type SendMessageResponse = SuccessResponseT<SendMessageResultT>;

/**
 * Send a message and get the bot's answer back in the same response.
 *
 * The answer is **not** re-fetched afterwards: `POST /messages` already returns both rows, so
 * `commit` writes them straight into the history cache (see `lib/history.ts` for why that
 * matters on a slow connection).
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
            const key = messagesKey(conversationId);
            const cached = queryClient.getQueryData<InfiniteData<MessagesPageT>>(key);

            if (!cached || cached.pages.length === 0) {
                // Nothing cached to merge into (the query never ran): fall back to a refetch so
                // the view still converges rather than silently dropping the exchange.
                queryClient.invalidateQueries({ queryKey: key });
            } else {
                queryClient.setQueryData<InfiniteData<MessagesPageT>>(key, (previous) =>
                    prependExchange(previous, result)
                );
            }

            // The conversation list is ordered by last activity.
            queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
        },
        [queryClient, conversationId]
    );

    return { ...mutation, commit };
};

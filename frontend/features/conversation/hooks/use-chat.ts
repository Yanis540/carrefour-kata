"use client";

import { useCallback, useMemo, useState } from "react";
import type { MessageT } from "@/types/api";
import { useActiveConversation } from "./use-conversation.api";
import { useMessages } from "./use-messages.api";
import { useSendMessage } from "./use-send-message.api";

/** A message that exists on screen but not yet in the database. */
export type PendingMessageT = Pick<MessageT, "content"> & { id: string; pending: true };

/** How long the typing indicator stays up at minimum, in milliseconds. */
const MIN_TYPING_MS = 600;

/**
 * The one hook the chat screen consumes.
 *
 * It composes the three API hooks and owns the optimistic bubble, so every component below it
 * is presentational: they receive messages and a `send` function, and hold no state.
 */
export const useChat = () => {
    const { conversation, isLoading: isLoadingConversation, isError } = useActiveConversation();
    const history = useMessages(conversation?.id);
    const sendMessage = useSendMessage(conversation?.id);

    // Rendered immediately so the user sees their own words without waiting for the server;
    // dropped once the refetched history contains the real row.
    const [pending, setPending] = useState<PendingMessageT | null>(null);
    const [isReplying, setIsReplying] = useState(false);

    const send = useCallback(
        async (content: string) => {
            const trimmed = content.trim();
            if (!trimmed || !conversation) return;

            setPending({ id: `pending-${Date.now()}`, content: trimmed, pending: true });
            setIsReplying(true);
            const startedAt = Date.now();

            try {
                const result = await sendMessage.mutateAsync(trimmed);

                // A keyword lookup answers in a few milliseconds, so without a floor the typing
                // indicator appears and vanishes inside one frame and the reply seems to
                // teleport. The wait only ever pads a fast answer — a slow one has already
                // spent longer than this.
                const elapsed = Date.now() - startedAt;
                if (elapsed < MIN_TYPING_MS) {
                    await new Promise((resolve) => setTimeout(resolve, MIN_TYPING_MS - elapsed));
                }

                // One commit, in this order: the real rows land in the cache as the optimistic
                // bubble and the indicator are dropped. React batches all three, so the exchange
                // never flickers through a state where the message the user just sent is gone.
                sendMessage.commit(result);
                setPending(null);
                setIsReplying(false);
            } catch {
                // The error is already surfaced by the mutation's `onError` handler; here we
                // only have to put the composer back in a usable state.
                setPending(null);
                setIsReplying(false);
            }
        },
        [conversation, sendMessage]
    );

    const messages = useMemo(() => history.messages, [history.messages]);

    return {
        conversation,
        messages,
        pending,
        /** True while the bot is composing — drives the typing indicator. */
        isReplying,
        isLoading: isLoadingConversation || history.isLoading,
        isError: isError || history.isError,
        isEmpty: !history.isLoading && messages.length === 0 && !pending,
        hasOlder: history.hasOlder,
        isLoadingOlder: history.isLoadingOlder,
        loadOlder: history.loadOlder,
        send,
    };
};

"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/features/auth/lib/api";
import { useAuth } from "@/features/auth/stores/use-auth.store";
import errorHandler from "@/util/error.handler";
import type { ConversationT, SuccessResponseT } from "@/types/api";

type ConversationsResponse = SuccessResponseT<{ conversations: ConversationT[] }>;
type ConversationResponse = SuccessResponseT<{ conversation: ConversationT }>;

export const CONVERSATIONS_KEY = ["conversations"] as const;

/**
 * The user's active conversation, created on first visit.
 *
 * The kata is a single support thread, so the UI does not expose a conversation list: it opens
 * the most recent one and creates it if the account has none. The API is per-conversation
 * anyway, so adding a switcher later needs no backend change.
 */
export const useActiveConversation = () => {
    const credentials = useAuth((state) => state.credentials);
    const queryClient = useQueryClient();

    const { data, isLoading, isError, refetch } = useQuery({
        queryKey: [...CONVERSATIONS_KEY, credentials?.username],
        enabled: !!credentials,
        retry: false,
        queryFn: async () => {
            const listed = await api<ConversationsResponse>("/api/conversations");
            const existing = listed.data.conversations[0];
            if (existing) return existing;

            // No conversation yet — create the one this account will chat in.
            const created = await api<ConversationResponse>("/api/conversations", {
                method: "POST",
                body: { title: "Support" },
            });
            queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
            return created.data.conversation;
        },
        // A failure here means an empty screen, so surface it rather than failing silently.
        throwOnError: (error) => {
            errorHandler(error);
            return false;
        },
    });

    return { conversation: data ?? null, isLoading, isError, refetch };
};

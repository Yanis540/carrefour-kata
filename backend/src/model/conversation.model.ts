import { Prisma } from "@prisma/client";
import { db } from "@/model/db";

/**
 * Data access for conversations.
 *
 * Every lookup takes the owner's id as part of the *query*, not as a check performed afterwards:
 * a conversation belonging to someone else simply does not come back. Ownership can therefore
 * never be forgotten by a caller.
 */

export const ConversationSelect = Prisma.validator<Prisma.ConversationSelect>()({
    id: true,
    user_id: true,
    title: true,
    created_at: true,
    updated_at: true,
});

export type ConversationT = Prisma.ConversationGetPayload<{ select: typeof ConversationSelect }>;

/** The user's conversations, most recently active first. */
export const getConversationsOfUser = async (userId: string): Promise<ConversationT[]> =>
    db.conversation.findMany({
        where: { user_id: userId },
        orderBy: { updated_at: "desc" },
        select: ConversationSelect,
    });

/** One conversation, but only if this user owns it. */
export const getConversationOfUser = async (
    conversationId: string,
    userId: string
): Promise<ConversationT | null> =>
    db.conversation.findFirst({
        where: { id: conversationId, user_id: userId },
        select: ConversationSelect,
    });

export const createConversation = async (
    userId: string,
    title?: string
): Promise<ConversationT> =>
    db.conversation.create({
        data: { user_id: userId, ...(title ? { title } : {}) },
        select: ConversationSelect,
    });

/** Bump `updated_at` so the conversation list stays ordered by real activity. */
export const touchConversation = async (conversationId: string): Promise<void> => {
    await db.conversation.update({
        where: { id: conversationId },
        data: { updated_at: new Date() },
    });
};

import { Prisma, type MessageSender } from "@prisma/client";
import { db } from "@/model/db";

/** Data access for messages. Always scoped to a conversation. */

export const MessageSelect = Prisma.validator<Prisma.MessageSelect>()({
    id: true,
    conversation_id: true,
    sender: true,
    content: true,
    matched_rule_id: true,
    suggestions: true,
    created_at: true,
});

export type MessageT = Prisma.MessageGetPayload<{ select: typeof MessageSelect }>;

/**
 * One page of history, **newest first** — page 1 is what the user last said and last heard.
 * The `id` tiebreak keeps the order total when two rows share a timestamp, so paging can never
 * show or skip a message because of a millisecond collision.
 */
export const getMessagesOfConversation = async (
    conversationId: string,
    { page, limit }: { page: number; limit: number }
): Promise<{ messages: MessageT[]; total: number }> => {
    const where: Prisma.MessageWhereInput = { conversation_id: conversationId };

    const [messages, total] = await Promise.all([
        db.message.findMany({
            where,
            orderBy: [{ created_at: "desc" }, { id: "desc" }],
            skip: (page - 1) * limit,
            take: limit,
            select: MessageSelect,
        }),
        db.message.count({ where }),
    ]);

    return { messages, total };
};

export const createMessage = async (data: {
    conversation_id: string;
    sender: MessageSender;
    content: string;
    matched_rule_id?: string | null;
    /** Quick replies offered with this answer; always empty for a user message. */
    suggestions?: string[];
}): Promise<MessageT> => db.message.create({ data, select: MessageSelect });

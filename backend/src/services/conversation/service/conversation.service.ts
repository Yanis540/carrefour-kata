import { MessageSender } from "@prisma/client";
import { HttpCodes } from "@/config/Errors";
import {
    createConversation,
    getConversationOfUser,
    getConversationsOfUser,
    touchConversation,
    type ConversationT,
} from "@/model/conversation.model";
import { createMessage, getMessagesOfConversation, type MessageT } from "@/model/message.model";
import type { UserPublicT } from "@/model/user.model";
import type { IService } from "@/services/service.types";
import { ErrorResponseC, SuccessResponseC } from "@/types/services.response";
import { formatString } from "@/utils/Strings";
import { createPaginationResult, type PaginationSchema } from "@/validators/pagination.validator";
import conversationLogs, {
    conversationLogger,
    type IConversationLogs,
} from "./conversation.logs";
import type { CreateConversationSchema, SendMessageSchema } from "./conversation.validator";
import type { IKeywordStrategy } from "./strategies/keyword.strategy";

export type SendMessageResultT = {
    user_message: MessageT;
    system_message: MessageT;
};

export type MessageHistoryT = {
    messages: MessageT[];
    pagination: PaginationResultT;
};

/**
 * Conversations and the chat exchange.
 *
 * The service orchestrates and owns ownership; it does not decide what the bot says — that is
 * {@link IKeywordStrategy}. Every method takes the acting user, and every read is scoped to them in
 * the query itself, so one user's conversation is not merely hidden from another, it is
 * unreachable.
 */
export interface IConversationService extends IService {
    executeGetConversations(user: UserPublicT): Promise<ResponseT<{ conversations: ConversationT[] }>>;
    executeCreateConversation(
        user: UserPublicT,
        data: CreateConversationSchema
    ): Promise<ResponseT<{ conversation: ConversationT }>>;
    executeGetMessages(
        user: UserPublicT,
        conversationId: string,
        query: PaginationSchema
    ): Promise<ResponseT<MessageHistoryT>>;
    executeSendMessage(
        user: UserPublicT,
        conversationId: string,
        data: SendMessageSchema
    ): Promise<ResponseT<SendMessageResultT>>;
}

export type ConversationServiceDeps = {
    strategy: IKeywordStrategy;
};

export class ConversationService implements IConversationService {
    constructor(private deps: ConversationServiceDeps) {}

    async executeGetConversations(
        user: UserPublicT
    ): Promise<ResponseT<{ conversations: ConversationT[] }>> {
        try {
            const conversations = await getConversationsOfUser(user.id);

            const resp: ICode<IConversationLogs> = conversationLogs.LIST_CONVERSATIONS_SUCCESS;
            const message = formatString(resp.message, { count: conversations.length });
            conversationLogger.debug(message, { type: resp.type });

            return new SuccessResponseC(HttpCodes.OK.code, resp.type, { conversations }, message);
        } catch (error) {
            return this.genericError(error);
        }
    }

    async executeCreateConversation(
        user: UserPublicT,
        data: CreateConversationSchema
    ): Promise<ResponseT<{ conversation: ConversationT }>> {
        try {
            const conversation = await createConversation(user.id, data.title);

            const resp: ICode<IConversationLogs> = conversationLogs.CREATE_CONVERSATION_SUCCESS;
            conversationLogger.info(resp.message, { type: resp.type });

            return new SuccessResponseC(
                HttpCodes.Created.code,
                resp.type,
                { conversation },
                resp.message
            );
        } catch (error) {
            return this.genericError(error);
        }
    }

    async executeGetMessages(
        user: UserPublicT,
        conversationId: string,
        query: PaginationSchema
    ): Promise<ResponseT<MessageHistoryT>> {
        try {
            const conversation = await getConversationOfUser(conversationId, user.id);
            if (!conversation) return this.notFound();

            // Page 1 is the newest slice; higher pages walk backwards into history.
            const { messages, total } = await getMessagesOfConversation(conversationId, query);

            const resp: ICode<IConversationLogs> = conversationLogs.GET_MESSAGES_SUCCESS;
            const message = formatString(resp.message, { count: messages.length, total });
            conversationLogger.debug(message, { type: resp.type });

            return new SuccessResponseC(
                HttpCodes.OK.code,
                resp.type,
                {
                    messages,
                    pagination: createPaginationResult({
                        page: query.page,
                        limit: query.limit,
                        total,
                        totalSelected: messages.length,
                    }),
                },
                message
            );
        } catch (error) {
            return this.genericError(error);
        }
    }

    async executeSendMessage(
        user: UserPublicT,
        conversationId: string,
        data: SendMessageSchema
    ): Promise<ResponseT<SendMessageResultT>> {
        try {
            const conversation = await getConversationOfUser(conversationId, user.id);
            if (!conversation) return this.notFound();

            const reply = await this.deps.strategy.resolve(data.content);
            if (!reply) {
                // The catalogue is empty or has no fallback — a configuration problem, not a
                // client one. Persisting the user's message and then failing would leave a
                // half-exchange in the history, so nothing is written.
                const resp: ICode<IConversationLogs> = conversationLogs.NO_REPLY_AVAILABLE;
                conversationLogger.error(resp.message, { type: resp.type });
                return new ErrorResponseC(
                    HttpCodes.InternalServerError.code,
                    resp.type,
                    resp.message
                );
            }

            const user_message = await createMessage({
                conversation_id: conversationId,
                sender: MessageSender.USER,
                content: data.content,
            });

            const system_message = await createMessage({
                conversation_id: conversationId,
                sender: MessageSender.SYSTEM,
                content: reply.response,
                matched_rule_id: reply.matched_rule_id,
                suggestions: reply.suggestions,
            });

            await touchConversation(conversationId);

            const resp: ICode<IConversationLogs> = conversationLogs.SEND_MESSAGE_SUCCESS;
            const message = formatString(resp.message, { strategy: this.deps.strategy.name });
            conversationLogger.info(message, { type: resp.type });

            return new SuccessResponseC(
                HttpCodes.Created.code,
                resp.type,
                { user_message, system_message },
                message
            );
        } catch (error) {
            return this.genericError(error);
        }
    }

    private notFound(): ErrorResponseC {
        const resp: ICode<IConversationLogs> = conversationLogs.CONVERSATION_NOT_FOUND;
        return new ErrorResponseC(HttpCodes.NotFound.code, resp.type, resp.message);
    }

    private genericError(error: unknown): ErrorResponseC {
        const resp: ICode<IConversationLogs> = conversationLogs.CONVERSATION_GENERIC_ERROR;
        const message = formatString(resp.message, { error: (error as Error).message });
        conversationLogger.error(message, { type: resp.type });

        return new ErrorResponseC(HttpCodes.InternalServerError.code, resp.type, message, error);
    }
}

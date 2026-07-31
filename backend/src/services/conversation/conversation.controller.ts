import type { Request, Response } from "express";
import { services } from "@/container";
import { respond } from "@/utils/Response";
import {
    conversationIdParamsSchema,
    createConversationSchema,
    messagesQuerySchema,
    sendMessageSchema,
} from "./service/conversation.validator";

// GET /api/conversations
export const getConversations = async (req: Request, res: Response) => {
    return respond(res, await services.conversationService.executeGetConversations(req.user!));
};

// POST /api/conversations
export const createConversation = async (req: Request, res: Response) => {
    const data = createConversationSchema.parse(req.body);
    return respond(
        res,
        await services.conversationService.executeCreateConversation(req.user!, data)
    );
};

// GET /api/conversations/:conversationId/messages
export const getMessages = async (req: Request, res: Response) => {
    const { conversationId } = conversationIdParamsSchema.parse(req.params);
    const query = messagesQuerySchema.parse(req.query);
    return respond(
        res,
        await services.conversationService.executeGetMessages(req.user!, conversationId, query)
    );
};

// POST /api/conversations/:conversationId/messages
export const sendMessage = async (req: Request, res: Response) => {
    const { conversationId } = conversationIdParamsSchema.parse(req.params);
    const data = sendMessageSchema.parse(req.body);
    return respond(
        res,
        await services.conversationService.executeSendMessage(req.user!, conversationId, data)
    );
};

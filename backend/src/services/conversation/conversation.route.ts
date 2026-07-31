import { Router } from "express";
import { authUser } from "@/middlewares/auth.middleware";
import {
    createConversation,
    getConversations,
    getMessages,
    sendMessage,
} from "./conversation.controller";
import {
    createConversationLimiter,
    getMessagesLimiter,
    listConversationsLimiter,
    sendMessageLimiter,
} from "./service/conversation.ratelimitor";
import {
    validatorCreateConversation,
    validatorGetMessages,
    validatorSendMessage,
} from "./service/conversation.validator";

const router = Router();

// Nothing here is reachable anonymously: a conversation only exists relative to its owner.
router.use(authUser);

router.get("/", listConversationsLimiter, getConversations);
router.post("/", createConversationLimiter, validatorCreateConversation, createConversation);
router.get("/:conversationId/messages", getMessagesLimiter, validatorGetMessages, getMessages);
router.post("/:conversationId/messages", sendMessageLimiter, validatorSendMessage, sendMessage);

export const conversationsRouter = router;

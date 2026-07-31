import { z } from "zod";
import { body_validator, params_validator, query_validator } from "@/middlewares/validator.middleware";
import { paginationSchema } from "@/validators/pagination.validator";

/** The longest message the chat accepts. Mirrored by the frontend composer's counter. */
export const MESSAGE_MAX_LENGTH = 1000;

export const sendMessageSchema = z
    .object({
        content: z
            .string()
            .trim()
            .min(1, "A message cannot be empty")
            .max(MESSAGE_MAX_LENGTH, `A message cannot exceed ${MESSAGE_MAX_LENGTH} characters`),
    })
    .strict();

export type SendMessageSchema = z.infer<typeof sendMessageSchema>;

export const createConversationSchema = z
    .object({
        title: z.string().trim().min(1).max(80).optional(),
    })
    .strict();

export type CreateConversationSchema = z.infer<typeof createConversationSchema>;

export const conversationIdParamsSchema = z
    .object({
        conversationId: z.uuid("Not a valid conversation id"),
    })
    .strict();

export type ConversationIdParamsSchema = z.infer<typeof conversationIdParamsSchema>;

export const messagesQuerySchema = paginationSchema;

export const validatorCreateConversation = [body_validator(createConversationSchema)];
export const validatorConversationId = [params_validator(conversationIdParamsSchema)];
export const validatorGetMessages = [
    params_validator(conversationIdParamsSchema),
    query_validator(messagesQuerySchema),
];
export const validatorSendMessage = [
    params_validator(conversationIdParamsSchema),
    body_validator(sendMessageSchema),
];

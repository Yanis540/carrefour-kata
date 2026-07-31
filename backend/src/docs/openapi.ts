import { z } from "zod";
import { credentialsSchema } from "@/services/auth";
import {
    createConversationSchema,
    sendMessageSchema,
} from "@/services/conversation";
import { paginationSchema } from "@/validators/pagination.validator";
import authLogs from "@/services/auth/service/auth.logs";
import conversationLogs from "@/services/conversation/service/conversation.logs";
import healthLogs from "@/services/health/service/health.logs";
import { PORT } from "@/config/env";

/**
 * The OpenAPI document, generated from the SAME zod schemas the routes validate with.
 *
 * That is the whole point: a hand-written spec drifts the first time a field changes, and the
 * documentation quietly starts lying. Here, `sendMessageSchema` is the single definition of
 * what `POST /messages` accepts — the validator middleware, the controller's typed parse and
 * this page all read it.
 *
 * Response shapes are declared below rather than derived, because the API produces them and
 * never parses them; they are documentation, and they are kept next to the `type` constants
 * from each service's log dictionary so a renamed code shows up here too.
 */

const toSchema = (schema: z.ZodType, io: "input" | "output" = "input") =>
    z.toJSONSchema(schema, { target: "openapi-3.0", io }) as Record<string, unknown>;

/** Turn an object schema into a list of OpenAPI query parameters — page/limit, in one place. */
const toQueryParameters = (schema: z.ZodObject) => {
    const json = toSchema(schema) as {
        properties: Record<string, unknown>;
        required?: string[];
    };
    return Object.entries(json.properties).map(([name, property]) => ({
        name,
        in: "query" as const,
        required: json.required?.includes(name) ?? false,
        schema: property,
    }));
};

// --- the shapes the API answers with ----------------------------------------------------

const userSchema = z.object({
    id: z.uuid(),
    username: z.string(),
    created_at: z.string().describe("ISO 8601 timestamp"),
});

const conversationSchema = z.object({
    id: z.uuid(),
    user_id: z.uuid(),
    title: z.string(),
    created_at: z.string(),
    updated_at: z.string(),
});

const messageSchema = z.object({
    id: z.uuid(),
    conversation_id: z.uuid(),
    sender: z.enum(["USER", "SYSTEM"]),
    content: z.string(),
    matched_rule_id: z
        .uuid()
        .nullable()
        .describe("Which keyword rule produced this answer; null for user messages and fallbacks"),
    suggestions: z
        .array(z.string())
        .describe("Quick replies offered with this answer; always empty on a user message"),
    created_at: z.string(),
});

const paginationResultSchema = z.object({
    page: z.number().int(),
    limit: z.number().int(),
    total: z.number().int(),
    totalSelected: z.number().int(),
    totalPages: z.number().int(),
});

/** Every success answers this envelope; only `data` and `type` change. */
const success = (data: z.ZodType, type: string) =>
    toSchema(
        z.object({
            status: z.literal("success"),
            type: z.literal(type),
            data,
            message: z.string(),
        }),
        "output"
    );

const errorEnvelope = toSchema(
    z.object({
        status: z.literal("error"),
        type: z.string().describe("Stable machine-readable code — switch on this, not on message"),
        code: z.number().int(),
        message: z.string(),
        error: z.unknown().optional().describe("Validation details; only sent in development"),
    }),
    "output"
);

const errorResponse = (description: string) => ({
    description,
    content: { "application/json": { schema: errorEnvelope } },
});

const jsonBody = (schema: z.ZodType) => ({
    required: true,
    content: { "application/json": { schema: toSchema(schema) } },
});

const jsonResponse = (description: string, schema: Record<string, unknown>) => ({
    description,
    content: { "application/json": { schema } },
});

const conversationIdParameter = {
    name: "conversationId",
    in: "path" as const,
    required: true,
    schema: { type: "string", format: "uuid" },
    description: "A conversation you own. Anything else answers 404.",
};

export const openapiDocument = {
    openapi: "3.0.3",
    info: {
        title: "Support Chatbot API",
        version: "1.0.0",
        description: [
            "A keyword-based support chatbot.",
            "",
            "**Authentication** is HTTP Basic: send `Authorization: Basic base64(username:password)`",
            "on every call under `/api/conversations` and on `/api/auth/me`. There is no session and",
            "no token — the credentials are verified per request.",
            "",
            "**Every response uses one of two envelopes.** `type` is a stable machine-readable code",
            "taken from the service's log dictionary; clients switch on it, never on `message`.",
            "",
            "**History is newest first.** `?page=1` is the most recent slice and each next page walks",
            "further back in time.",
            "",
            "A conversation belonging to somebody else answers **404, not 403** — a 403 would confirm",
            "that the id exists.",
        ].join("\n"),
    },
    servers: [{ url: `http://localhost:${PORT}`, description: "Local development" }],
    tags: [
        { name: "Health", description: "Liveness" },
        { name: "Auth", description: "Accounts and credentials" },
        { name: "Conversations", description: "Chat threads and messages" },
    ],
    components: {
        securitySchemes: {
            basicAuth: { type: "http", scheme: "basic" },
        },
    },
    paths: {
        "/health": {
            get: {
                tags: ["Health"],
                summary: "Liveness probe",
                description:
                    "Also checks the database with a trivial query — a probe that never touches it would report healthy while every real endpoint fails.",
                responses: {
                    200: jsonResponse(
                        "The service is up",
                        success(
                            z.object({
                                status: z.literal("ok"),
                                uptime: z.number().describe("Seconds since the process started"),
                                database: z.enum(["up", "down"]),
                            }),
                            healthLogs.HEALTH_CHECK_SUCCESS.type
                        )
                    ),
                    500: errorResponse("The database did not answer"),
                },
            },
        },

        "/api/auth/signup": {
            post: {
                tags: ["Auth"],
                summary: "Create an account",
                requestBody: jsonBody(credentialsSchema),
                responses: {
                    201: jsonResponse(
                        "Account created",
                        success(z.object({ user: userSchema }), authLogs.SIGN_UP_SUCCESS.type)
                    ),
                    400: errorResponse("Invalid username or password"),
                    409: errorResponse(`Username already taken (${authLogs.USERNAME_TAKEN.type})`),
                },
            },
        },

        "/api/auth/login": {
            post: {
                tags: ["Auth"],
                summary: "Verify credentials",
                description:
                    "Returns the user so a client can confirm the credentials before storing them. An unknown username and a wrong password answer identically, so this cannot be used to enumerate accounts.",
                requestBody: jsonBody(credentialsSchema),
                responses: {
                    200: jsonResponse(
                        "Credentials accepted",
                        success(z.object({ user: userSchema }), authLogs.LOGIN_SUCCESS.type)
                    ),
                    400: errorResponse("Malformed body"),
                    401: errorResponse(
                        `Wrong username or password (${authLogs.INVALID_CREDENTIALS.type})`
                    ),
                },
            },
        },

        "/api/auth/me": {
            get: {
                tags: ["Auth"],
                summary: "The signed-in user",
                security: [{ basicAuth: [] }],
                responses: {
                    200: jsonResponse(
                        "The caller",
                        success(z.object({ user: userSchema }), authLogs.ME_SUCCESS.type)
                    ),
                    401: errorResponse("Missing or invalid credentials"),
                },
            },
        },

        "/api/conversations": {
            get: {
                tags: ["Conversations"],
                summary: "List your conversations",
                description: "Most recently active first. Only ever your own.",
                security: [{ basicAuth: [] }],
                responses: {
                    200: jsonResponse(
                        "Your conversations",
                        success(
                            z.object({ conversations: z.array(conversationSchema) }),
                            conversationLogs.LIST_CONVERSATIONS_SUCCESS.type
                        )
                    ),
                    401: errorResponse("Missing or invalid credentials"),
                },
            },
            post: {
                tags: ["Conversations"],
                summary: "Start a conversation",
                security: [{ basicAuth: [] }],
                requestBody: jsonBody(createConversationSchema),
                responses: {
                    201: jsonResponse(
                        "Created",
                        success(
                            z.object({ conversation: conversationSchema }),
                            conversationLogs.CREATE_CONVERSATION_SUCCESS.type
                        )
                    ),
                    400: errorResponse("Invalid title"),
                    401: errorResponse("Missing or invalid credentials"),
                },
            },
        },

        "/api/conversations/{conversationId}/messages": {
            get: {
                tags: ["Conversations"],
                summary: "Read the history",
                description:
                    "**Newest first.** Page 1 is the most recent slice; higher pages go further back in time.",
                security: [{ basicAuth: [] }],
                parameters: [conversationIdParameter, ...toQueryParameters(paginationSchema)],
                responses: {
                    200: jsonResponse(
                        "One page of history",
                        success(
                            z.object({
                                messages: z.array(messageSchema),
                                pagination: paginationResultSchema,
                            }),
                            conversationLogs.GET_MESSAGES_SUCCESS.type
                        )
                    ),
                    400: errorResponse("Invalid id or pagination"),
                    401: errorResponse("Missing or invalid credentials"),
                    404: errorResponse(
                        `Unknown conversation, or one you do not own (${conversationLogs.CONVERSATION_NOT_FOUND.type})`
                    ),
                },
            },
            post: {
                tags: ["Conversations"],
                summary: "Send a message",
                description:
                    "Persists your message, resolves the answer through the reply strategy, persists it too, and returns **both** rows — so a client never needs a follow-up read.",
                security: [{ basicAuth: [] }],
                parameters: [conversationIdParameter],
                requestBody: jsonBody(sendMessageSchema),
                responses: {
                    201: jsonResponse(
                        "The exchange",
                        success(
                            z.object({
                                user_message: messageSchema,
                                system_message: messageSchema,
                            }),
                            conversationLogs.SEND_MESSAGE_SUCCESS.type
                        )
                    ),
                    400: errorResponse("Empty or oversized message"),
                    401: errorResponse("Missing or invalid credentials"),
                    404: errorResponse("Unknown conversation, or one you do not own"),
                    429: errorResponse("Rate limit exceeded"),
                },
            },
        },
    },
} as const;

import Logger from "@/utils/Logger";

export type IConversationLogs =
    | "LIST_CONVERSATIONS_SUCCESS"
    | "CREATE_CONVERSATION_SUCCESS"
    | "GET_MESSAGES_SUCCESS"
    | "SEND_MESSAGE_SUCCESS"
    | "CONVERSATION_NOT_FOUND"
    | "NO_REPLY_AVAILABLE"
    | "CONVERSATION_GENERIC_ERROR";

export const conversationLogs: IErrors<IConversationLogs> = {
    LIST_CONVERSATIONS_SUCCESS: {
        code: 0,
        message: "Listed {count} conversation(s).",
        type: "LIST_CONVERSATIONS_SUCCESS",
    },
    CREATE_CONVERSATION_SUCCESS: {
        code: 0,
        message: "Conversation created.",
        type: "CREATE_CONVERSATION_SUCCESS",
    },
    GET_MESSAGES_SUCCESS: {
        code: 0,
        message: "Returned {count} message(s) of {total}.",
        type: "GET_MESSAGES_SUCCESS",
    },
    SEND_MESSAGE_SUCCESS: {
        code: 0,
        message: "Replied with the {strategy} strategy.",
        type: "SEND_MESSAGE_SUCCESS",
    },
    // Answered for a conversation that does not exist AND for one owned by somebody else:
    // a 403 would confirm that the id is real, which is itself a leak.
    CONVERSATION_NOT_FOUND: {
        code: 1,
        message: "Conversation not found.",
        type: "CONVERSATION_NOT_FOUND",
    },
    NO_REPLY_AVAILABLE: {
        code: 1,
        message: "No answer could be produced — the keyword catalogue looks empty.",
        type: "NO_REPLY_AVAILABLE",
    },
    CONVERSATION_GENERIC_ERROR: {
        code: 1,
        message: "Conversation error: {error}.",
        type: "CONVERSATION_GENERIC_ERROR",
    },
} as const;

export default conversationLogs;

export const conversationLogger = new Logger("conversation");

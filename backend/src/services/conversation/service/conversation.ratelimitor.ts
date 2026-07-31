import { rate_limitor } from "@/libs/rate-limitor";

export const listConversationsLimiter = rate_limitor({ limit: 120 });
export const createConversationLimiter = rate_limitor({ limit: 30 });
export const getMessagesLimiter = rate_limitor({ limit: 240 });
/** The only endpoint that writes on every call — the one worth a real budget. */
export const sendMessageLimiter = rate_limitor({ limit: 60 });

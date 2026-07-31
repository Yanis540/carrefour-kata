/**
 * The HTTP contract, as consumed by the frontend.
 *
 * These shapes mirror the backend's zod schemas and Prisma selects. They are re-declared here
 * rather than imported from a shared package so that each project installs and builds on its
 * own — the duplication is deliberate and noted in the README.
 */

export interface SuccessResponseT<T> {
    status: "success";
    type: string;
    data: T;
    message: string;
}

export interface ErrorResponseT {
    status: "error";
    type: string;
    code: number;
    message: string;
    error?: unknown;
}

export interface PaginationResultT {
    page: number;
    limit: number;
    total: number;
    totalSelected: number;
    totalPages: number;
}

export type MessageSenderT = "USER" | "SYSTEM";

export interface MessageT {
    id: string;
    conversation_id: string;
    sender: MessageSenderT;
    content: string;
    matched_rule_id: string | null;
    /** Quick replies offered with this answer. Always empty on a user message. */
    suggestions: string[];
    created_at: string;
}

export interface ConversationT {
    id: string;
    user_id: string;
    title: string;
    created_at: string;
    updated_at: string;
}

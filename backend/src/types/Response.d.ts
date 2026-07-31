/**
 * The response envelope, declared globally so services and controllers use it without an import.
 *
 * Every endpoint answers one of these two shapes — there is no third. `type` is a stable
 * machine-readable code taken from the service's log dictionary (`<domain>.logs.ts`); the
 * frontend switches on it, while `message` is the human-facing sentence.
 */

interface SuccessResponseI<T = unknown> {
    status: "success";
    type: string;
    data: T;
    message: string;
}

interface ErrorResponseI {
    status: "error";
    type: string;
    code: number;
    message: string;
    /** Validation details and the like — only serialised in development. */
    error?: unknown;
}

/** What every service method returns: the outcome, not an exception. */
type ResponseT<S = unknown> = SuccessResponseI<S> | ErrorResponseI;

/** Offset pagination metadata returned next to any paginated collection. */
interface PaginationResultT {
    page: number;
    limit: number;
    total: number;
    totalSelected: number;
    totalPages: number;
}

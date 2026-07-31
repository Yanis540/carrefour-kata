import { AxiosError } from "axios";
import { toast } from "sonner";
import type { ErrorResponseT } from "@/types/api";

/**
 * Turn any thrown value into a message the user can act on.
 *
 * The backend answers a stable error envelope, so its `message` is written for humans and is
 * shown as-is. Anything else falls back to a generic sentence rather than leaking a stack trace
 * into the UI. Passed straight to react-query as `onError: errorHandler`.
 */
export default function errorHandler(error: unknown): void {
    toast.error(errorMessage(error));
}

export function errorMessage(error: unknown, fallback = "Something went wrong."): string {
    if (error instanceof AxiosError) {
        const payload = error.response?.data as ErrorResponseT | undefined;
        if (payload?.message) return payload.message;
        if (error.code === "ERR_NETWORK") return "Cannot reach the server. Is the API running?";
    }
    return fallback;
}

/** A 401 means the stored credentials are gone or wrong — the caller signs the user out. */
export function isUnauthorized(error: unknown): boolean {
    return error instanceof AxiosError && error.response?.status === 401;
}

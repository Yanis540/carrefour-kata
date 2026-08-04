import { AxiosError, AxiosHeaders } from "axios";
import { errorMessage, isUnauthorized } from "./error.handler";
import type { ErrorResponseT } from "@/types/api";

// The default export toasts; only the pure mapping is under test here, but importing the
// module pulls sonner in, so it is stubbed.
jest.mock("sonner", () => ({ toast: { error: jest.fn() } }));

/** An AxiosError carrying the backend's error envelope, as the browser would receive it. */
const backendError = (status: number, body: Partial<ErrorResponseT>) => {
    const error = new AxiosError("Request failed");
    error.response = {
        status,
        statusText: "",
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data: { status: "error", type: "SOME_TYPE", code: status, ...body },
    };
    return error;
};

describe("errorMessage", () => {
    test("🟢 shows the backend's message verbatim", () => {
        // The API writes `message` for humans, so the UI must not paraphrase it.
        const error = backendError(409, { message: 'The username "alice" is already taken.' });

        expect(errorMessage(error)).toBe('The username "alice" is already taken.');
    });

    test("🟢 turns a network failure into something actionable", () => {
        const error = new AxiosError("Network Error", AxiosError.ERR_NETWORK);

        expect(errorMessage(error)).toBe("Cannot reach the server. Is the API running?");
    });

    test("🟢 falls back for a response with no message, and for a non-axios throw", () => {
        expect(errorMessage(backendError(500, {}))).toBe("Something went wrong.");
        expect(errorMessage(new Error("boom"))).toBe("Something went wrong.");
        expect(errorMessage("just a string")).toBe("Something went wrong.");
    });

    test("🟢 honours a caller-supplied fallback", () => {
        expect(errorMessage(new Error("boom"), "Could not send.")).toBe("Could not send.");
    });
});

describe("isUnauthorized", () => {
    test("🟢 true only for a 401 — it is what signs a stale session out", () => {
        expect(isUnauthorized(backendError(401, { message: "nope" }))).toBe(true);
    });

    test("🔴 false for any other failure", () => {
        expect(isUnauthorized(backendError(404, { message: "nope" }))).toBe(false);
        expect(isUnauthorized(backendError(500, { message: "nope" }))).toBe(false);
        expect(isUnauthorized(new AxiosError("Network Error", AxiosError.ERR_NETWORK))).toBe(false);
        expect(isUnauthorized(new Error("boom"))).toBe(false);
    });
});

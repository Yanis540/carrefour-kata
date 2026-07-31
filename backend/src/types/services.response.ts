/**
 * What a service method hands back to its controller.
 *
 * Services do not throw and do not touch `res`: they return one of these two classes, and the
 * controller branches on `instanceof` to pick the writer. That keeps the business layer free of
 * Express, and makes a service unit-testable by reading its return value.
 */

export class SuccessResponseC<T = unknown> implements SuccessResponseI<T> {
    readonly status = "success" as const;

    constructor(
        /** HTTP status the controller should answer with — not serialised on success. */
        public code: number,
        public type: string,
        public data: T,
        public message: string
    ) {}
}

export class ErrorResponseC implements ErrorResponseI {
    readonly status = "error" as const;
    public error: unknown;

    constructor(
        public code: number,
        public type: string,
        public message: string,
        error?: unknown
    ) {
        this.error = error ?? message;
    }
}

export const isErrorResponse = (response: unknown): response is ErrorResponseC =>
    response instanceof ErrorResponseC;

export const isSuccessResponse = <T>(response: unknown): response is SuccessResponseC<T> =>
    response instanceof SuccessResponseC;

import assert from "node:assert";
import type { Response } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { HttpCodes } from "@/config/Errors";
import { InDev } from "@/config/env";
import { ErrorResponseC, SuccessResponseC } from "@/types/services.response";

/**
 * The only two functions that write to the wire.
 *
 * Centralising them is what makes the error contract stable: a `ZodError` always becomes a 400
 * with readable field messages, a Prisma failure always becomes an opaque 500 (a driver message
 * would leak the schema), and the `error` detail is only serialised in development.
 */

export function ErrorResponse(
    res: Response,
    code: number,
    type: string,
    message: string,
    error?: unknown
): void {
    assert(code >= 300, "An error code must be >= 300");

    let response: ErrorResponseI = {
        status: "error",
        type,
        code,
        message,
        error: InDev ? (error ?? message) : undefined,
    };

    // Invalid input is the client's problem and it deserves to know which field failed.
    if (error instanceof ZodError) {
        const details = error.issues
            .map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`)
            .join(", ");
        response = {
            ...response,
            code: HttpCodes.BadRequest.code,
            message: `Invalid input: ${details}`,
        };
    }

    // A database failure is never the client's business — answer opaquely, log the detail.
    if (
        error instanceof Prisma.PrismaClientKnownRequestError ||
        error instanceof Prisma.PrismaClientValidationError ||
        error instanceof Prisma.PrismaClientUnknownRequestError
    ) {
        response = {
            ...response,
            code: HttpCodes.InternalServerError.code,
            message: HttpCodes.InternalServerError.message,
        };
    }

    if (response.code === HttpCodes.InternalServerError.code && !InDev) {
        response = { ...response, message: HttpCodes.InternalServerError.message };
    }

    res.status(response.code).json(response);
}

export function SuccessResponse<T>(
    res: Response,
    code: number,
    type: string,
    data: T,
    message = "Successful"
): void {
    assert(code < 300, "A success code must be < 300");

    const response: SuccessResponseI<T> = { status: "success", type, data, message };
    res.status(code).json(response);
}

/**
 * Route a service outcome to the matching writer.
 *
 * Every controller ends with this call, so the mapping between what a service returned and what
 * the client receives is written once instead of being re-derived per endpoint.
 */
export function respond<T>(res: Response, response: ResponseT<T>): void {
    if (response instanceof SuccessResponseC)
        return SuccessResponse(res, response.code, response.type, response.data, response.message);

    if (response instanceof ErrorResponseC)
        return ErrorResponse(res, response.code, response.type, response.message, response.error);

    // Unreachable: services return one of the two classes above. Kept so a future service that
    // forgets the contract fails loudly instead of hanging the request.
    throw new Error("A service returned a value that is neither SuccessResponseC nor ErrorResponseC");
}

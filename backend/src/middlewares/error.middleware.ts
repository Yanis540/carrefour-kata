import type { NextFunction, Request, Response } from "express";
import { ExitCodes, HttpCodes } from "@/config/Errors";
import { globalLogger } from "@/utils/Logger";
import { ErrorResponse } from "@/utils/Response";
import { formatString } from "@/utils/Strings";

/**
 * Last line of defence, mounted after every route.
 *
 * Express 5 forwards a rejected handler promise here on its own — that is why this project does
 * not need `express-async-errors`. A `ZodError` that escapes a controller lands here too, and
 * `ErrorResponse` turns it into the normal 400 envelope rather than an HTML stack trace.
 */
export function errorMiddleware(
    error: Error & { statusCode?: number },
    _req: Request,
    res: Response,
    _next: NextFunction
): void {
    const status = error.statusCode ?? HttpCodes.InternalServerError.code;
    const message = error.message || HttpCodes.InternalServerError.message;

    const resp: ICode<IExitCodes> = ExitCodes.ERROR_GENERIC_MIDDLEWARE;
    globalLogger.error(
        `${formatString(resp.message, { error: message })}\nStack: ${error.stack ?? "no stack trace available"}`,
        { type: resp.type }
    );

    ErrorResponse(res, status, resp.type, message, error);
}

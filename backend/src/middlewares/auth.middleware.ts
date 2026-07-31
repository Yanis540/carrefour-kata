import type { NextFunction, Request, Response } from "express";
import { services } from "@/container";
import { HttpCodes } from "@/config/Errors";
import authLogs from "@/services/auth/service/auth.logs";
import { ErrorResponse } from "@/utils/Response";

/**
 * Resolve the caller from the `Authorization: Basic base64(username:password)` header and put
 * them on `req.user`.
 *
 * This is the single place credentials are read. Swapping Basic for a JWT means rewriting this
 * middleware and nothing else: every route below it only ever sees `req.user`.
 */
export const authUser = async (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;

    if (!header?.startsWith("Basic ")) {
        return unauthorized(res, authLogs.MISSING_CREDENTIALS.type, authLogs.MISSING_CREDENTIALS.message);
    }

    const decoded = Buffer.from(header.slice("Basic ".length), "base64").toString("utf8");
    // Split on the FIRST colon only — a password is allowed to contain one.
    const separator = decoded.indexOf(":");
    if (separator < 1) {
        return unauthorized(res, authLogs.MISSING_CREDENTIALS.type, authLogs.MISSING_CREDENTIALS.message);
    }

    const username = decoded.slice(0, separator);
    const password = decoded.slice(separator + 1);

    const response = await services.authService.executeAuthenticate(username, password);
    if (response.status === "error") {
        return unauthorized(res, response.type, response.message);
    }

    req.user = response.data.user;
    next();
};

function unauthorized(res: Response, type: string, message: string) {
    // The header is what makes this a real 401 rather than a bare status: it tells a client
    // (and the browser) which scheme to answer with.
    res.setHeader("WWW-Authenticate", 'Basic realm="carrefour-support-chatbot", charset="UTF-8"');
    return ErrorResponse(res, HttpCodes.Unauthorized.code, type, message);
}

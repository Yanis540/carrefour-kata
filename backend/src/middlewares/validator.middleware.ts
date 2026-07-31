import type { NextFunction, Request, Response } from "express";
import { ZodError, type ZodType } from "zod";
import { ExitCodes, HttpCodes, errorsLogger } from "@/config/Errors";
import { ErrorResponse } from "@/utils/Response";

/**
 * Validation happens twice on purpose: this middleware rejects a bad request early with a
 * uniform error shape, and the controller re-parses the same schema to recover the *typed*
 * value. The controller therefore never casts, and the route declares what it accepts.
 */

const make =
    (source: "body" | "query" | "params") =>
    (schema: ZodType) =>
    (req: Request, res: Response, next: NextFunction) => {
        try {
            schema.parse(req[source]);
            next();
        } catch (error) {
            errorsLogger.error(
                `Invalid ${source}: ${(error as ZodError).message}`,
                { type: ExitCodes.ERROR_GENERIC.type }
            );
            // ErrorResponse turns the ZodError into a 400 listing the offending fields.
            return ErrorResponse(
                res,
                HttpCodes.BadRequest.code,
                HttpCodes.BadRequest.type,
                HttpCodes.BadRequest.message,
                error
            );
        }
    };

export const body_validator = make("body");
export const query_validator = make("query");
export const params_validator = make("params");

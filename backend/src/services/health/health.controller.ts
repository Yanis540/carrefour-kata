import type { Request, Response } from "express";
import { services } from "@/container";
import { respond } from "@/utils/Response";

/**
 * Controllers do three things and nothing else: parse the request with the feature's zod
 * schema, call the service, hand the outcome to `respond`. No business logic, no database.
 */

// GET /health
export const getHealth = async (_req: Request, res: Response) => {
    return respond(res, await services.healthService.executeGetHealth());
};

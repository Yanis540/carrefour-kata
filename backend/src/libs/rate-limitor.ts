import rateLimit from "express-rate-limit";
import { InDev, InTest } from "@/config/env";
import { HttpCodes } from "@/config/Errors";
import { ErrorResponse } from "@/utils/Response";

/**
 * Per-endpoint rate limiting.
 *
 * Each route declares its own budget in a `<domain>.ratelimitor.ts` next to the service, so the
 * limit sits beside the handler it protects instead of in a global table nobody reads.
 *
 * Development and test runs get an effectively unlimited budget: a suite that replays the same
 * endpoint fifty times should fail on assertions, never on a 429 it did not ask for.
 */
const Permissive = InDev || InTest;

export const rate_limitor = (props?: { limit?: number; windowMs?: number }) =>
    rateLimit({
        windowMs: props?.windowMs ?? 60 * 1000,
        limit: Permissive ? 10_000 : (props?.limit ?? 100),
        standardHeaders: "draft-8",
        legacyHeaders: false,
        // Refused requests answer the same envelope as every other error.
        handler: (_req, res) =>
            ErrorResponse(
                res,
                HttpCodes.TooManyRequests.code,
                HttpCodes.TooManyRequests.type,
                HttpCodes.TooManyRequests.message
            ),
    });

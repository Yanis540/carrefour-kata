import { rate_limitor } from "@/libs/rate-limitor";

/**
 * Generous on purpose: the container HEALTHCHECK probes this every 10 seconds and an external
 * monitor may do the same, so the budget only has to stop someone hammering it.
 */
export const getHealthLimiter = rate_limitor({ limit: 120 });

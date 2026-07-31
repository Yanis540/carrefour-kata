import { rate_limitor } from "@/libs/rate-limitor";

/**
 * Credential endpoints are the ones worth throttling: they are the only place where guessing
 * pays off. Tight budgets here, generous everywhere else.
 */
export const signUpLimiter = rate_limitor({ limit: 10 });
export const loginLimiter = rate_limitor({ limit: 20 });
export const meLimiter = rate_limitor({ limit: 120 });

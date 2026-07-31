import { z } from "zod";

/**
 * Mirrors the backend's `credentialsSchema` so the form rejects what the API would reject,
 * before a round-trip. The server still validates — this is a UX shortcut, not a guarantee.
 */
export const credentialsSchema = z.object({
    username: z
        .string()
        .trim()
        .min(3, "Username must be at least 3 characters")
        .max(32, "Username must be at most 32 characters")
        .regex(/^[a-zA-Z0-9._-]+$/, "Letters, digits, dots, dashes and underscores only"),
    password: z
        .string()
        .min(8, "Password must be at least 8 characters")
        .max(128, "Password must be at most 128 characters"),
});

export type CredentialsSchema = z.infer<typeof credentialsSchema>;

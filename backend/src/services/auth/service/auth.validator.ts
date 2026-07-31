import { z } from "zod";
import { body_validator } from "@/middlewares/validator.middleware";

/**
 * The credential contract.
 *
 * `.strict()` rejects unexpected keys instead of ignoring them, so a client sending `role: admin`
 * gets a 400 rather than a silent surprise.
 */
export const credentialsSchema = z
    .object({
        username: z
            .string()
            .trim()
            .min(3, "Username must be at least 3 characters")
            .max(32, "Username must be at most 32 characters")
            .regex(
                /^[a-zA-Z0-9._-]+$/,
                "Username may only contain letters, digits, dots, dashes and underscores"
            ),
        password: z
            .string()
            .min(8, "Password must be at least 8 characters")
            .max(128, "Password must be at most 128 characters"),
    })
    .strict();

export type CredentialsSchema = z.infer<typeof credentialsSchema>;

export const validatorSignUp = [body_validator(credentialsSchema)];
export const validatorLogin = [body_validator(credentialsSchema)];

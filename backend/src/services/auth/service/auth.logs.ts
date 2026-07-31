import Logger from "@/utils/Logger";

export type IAuthLogs =
    | "SIGN_UP_SUCCESS"
    | "USERNAME_TAKEN"
    | "LOGIN_SUCCESS"
    | "INVALID_CREDENTIALS"
    | "MISSING_CREDENTIALS"
    | "ME_SUCCESS"
    | "AUTH_GENERIC_ERROR";

export const authLogs: IErrors<IAuthLogs> = {
    SIGN_UP_SUCCESS: {
        code: 0,
        message: 'Account created for "{username}".',
        type: "SIGN_UP_SUCCESS",
    },
    USERNAME_TAKEN: {
        code: 1,
        message: 'The username "{username}" is already taken.',
        type: "USERNAME_TAKEN",
    },
    LOGIN_SUCCESS: {
        code: 0,
        message: 'Signed in as "{username}".',
        type: "LOGIN_SUCCESS",
    },
    // Deliberately the same answer for an unknown username and a wrong password: telling them
    // apart would turn the login endpoint into a way to enumerate accounts.
    INVALID_CREDENTIALS: {
        code: 1,
        message: "Wrong username or password.",
        type: "INVALID_CREDENTIALS",
    },
    MISSING_CREDENTIALS: {
        code: 1,
        message: "Authentication required — send your credentials with the request.",
        type: "MISSING_CREDENTIALS",
    },
    ME_SUCCESS: { code: 0, message: "Current user resolved.", type: "ME_SUCCESS" },
    AUTH_GENERIC_ERROR: {
        code: 1,
        message: "Authentication error: {error}.",
        type: "AUTH_GENERIC_ERROR",
    },
} as const;

export default authLogs;

export const authLogger = new Logger("auth");

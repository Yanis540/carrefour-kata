import Logger from "@/utils/Logger";

/**
 * The health feature's log/response vocabulary.
 *
 * Every service owns one of these dictionaries. The `type` is what ends up in the response
 * envelope, so the frontend and the tests assert on `healthLogs.X.type` rather than on a string
 * literal. By convention `code: 0` marks a success/info entry and `code: 1` an error.
 */
export type IHealthLogs = "HEALTH_CHECK_SUCCESS" | "HEALTH_CHECK_ERROR";

export const healthLogs: IErrors<IHealthLogs> = {
    HEALTH_CHECK_SUCCESS: {
        code: 0,
        message: "Health check succeeded — up for {uptime}s.",
        type: "HEALTH_CHECK_SUCCESS",
    },
    HEALTH_CHECK_ERROR: {
        code: 1,
        message: "Health check failed: {error}.",
        type: "HEALTH_CHECK_ERROR",
    },
} as const;

export default healthLogs;

export const healthLogger = new Logger("health");

import Logger from "@/utils/Logger";

/**
 * The HTTP status vocabulary. Controllers and services never write a bare number: they pass
 * `HttpCodes.X.code` and `HttpCodes.X.type`, so the status and the envelope `type` can never
 * disagree, and every status the API can answer is enumerated in one place.
 */
export const HttpCodes: IErrors<IHttpStatusCodes> = {
    OK: { code: 200, message: "OK", type: "OK" },
    Created: { code: 201, message: "Created", type: "Created" },
    BadRequest: { code: 400, message: "Bad Request", type: "BadRequest" },
    Unauthorized: { code: 401, message: "Unauthorized", type: "Unauthorized" },
    Forbidden: { code: 403, message: "Forbidden", type: "Forbidden" },
    NotFound: { code: 404, message: "Not Found", type: "NotFound" },
    Conflict: { code: 409, message: "Conflict", type: "Conflict" },
    UnprocessableEntity: { code: 422, message: "Unprocessable Entity", type: "UnprocessableEntity" },
    TooManyRequests: { code: 429, message: "Too Many Requests", type: "TooManyRequests" },
    InternalServerError: { code: 500, message: "Internal Server Error", type: "InternalServerError" },
} as const;

/** Process exit codes — why the app refused to start, or gave up. */
export const ExitCodes: IErrors<IExitCodes> = {
    SUCCESS: { code: 0, message: "Success", type: "SUCCESS" },
    ERROR_GENERIC: { code: 1, message: "Generic error '{error}'", type: "ERROR_GENERIC" },
    ERROR_GENERIC_MIDDLEWARE: {
        code: 2,
        message: "Error middleware caught an error: '{error}'",
        type: "ERROR_GENERIC_MIDDLEWARE",
    },
    ENV_ERROR_COULDNT_FIND_FIELD: {
        code: 3,
        message: "Missing required env field '{field}'",
        type: "ENV_ERROR_COULDNT_FIND_FIELD",
    },
    DATABASE_CONNECTION_ERROR: {
        code: 4,
        message: "Could not connect to the database: '{error}'",
        type: "DATABASE_CONNECTION_ERROR",
    },
} as const;

export const errorsLogger = new Logger("errors");

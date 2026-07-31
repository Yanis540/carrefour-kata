/**
 * Error/log code vocabulary, declared globally.
 *
 * Every dictionary in the codebase — HTTP statuses, exit codes, per-service log codes — is an
 * `IErrors<T>`: a record keyed by the code's own name, whose entries carry the numeric code, a
 * `{placeholder}` message template (see `formatString`) and the `type` that travels into the
 * response envelope.
 */

interface ICode<T = string> {
    code: number;
    message: string;
    type: T;
}

type IErrors<T extends string | number | symbol = string> = Record<T, ICode<T>>;

type IHttpStatusCodes =
    | "OK"
    | "Created"
    | "BadRequest"
    | "Unauthorized"
    | "Forbidden"
    | "NotFound"
    | "Conflict"
    | "UnprocessableEntity"
    | "TooManyRequests"
    | "InternalServerError";

type IExitCodes =
    | "SUCCESS"
    | "ERROR_GENERIC"
    | "ERROR_GENERIC_MIDDLEWARE"
    | "ENV_ERROR_COULDNT_FIND_FIELD"
    | "DATABASE_CONNECTION_ERROR";

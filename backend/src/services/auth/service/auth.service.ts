import { Prisma } from "@prisma/client";
import { HttpCodes } from "@/config/Errors";
import {
    createUser,
    getUserByUsername,
    getUserCredentialsByUsername,
    type UserPublicT,
} from "@/model/user.model";
import type { IService } from "@/services/service.types";
import { ErrorResponseC, SuccessResponseC } from "@/types/services.response";
import { hashPassword, verifyPassword } from "@/utils/Password";
import { formatString } from "@/utils/Strings";
import authLogs, { authLogger, type IAuthLogs } from "./auth.logs";
import type { CredentialsSchema } from "./auth.validator";

/**
 * Authentication.
 *
 * The kata does not specify an auth mechanism, so this is the simplest thing that is still
 * honest: HTTP Basic. The client sends `Authorization: Basic base64(username:password)` on every
 * request and {@link IAuthService.executeAuthenticate} resolves it — the seam a JWT would take
 * over, with `authenticate` becoming "verify token" and nothing else changing.
 *
 * Passwords are never stored: only a bcrypt digest (see `utils/Password.ts`).
 */
export interface IAuthService extends IService {
    executeSignUp(data: CredentialsSchema): Promise<ResponseT<{ user: UserPublicT }>>;
    executeLogin(data: CredentialsSchema): Promise<ResponseT<{ user: UserPublicT }>>;
    /** Used by the `authUser` middleware on every authenticated request. */
    executeAuthenticate(
        username: string,
        password: string
    ): Promise<ResponseT<{ user: UserPublicT }>>;
    executeGetMe(user: UserPublicT): Promise<ResponseT<{ user: UserPublicT }>>;
}



export class AuthService implements IAuthService {
    async executeSignUp(data: CredentialsSchema): Promise<ResponseT<{ user: UserPublicT }>> {
        try {
            const password_hash = await hashPassword(data.password);
            const user = await createUser({ username: data.username, password_hash });

            const resp: ICode<IAuthLogs> = authLogs.SIGN_UP_SUCCESS;
            const message = formatString(resp.message, { username: user.username });
            authLogger.info(message, { type: resp.type });

            return new SuccessResponseC(HttpCodes.Created.code, resp.type, { user }, message);
        } catch (error) {
            // P2002 = unique violation. Catching it instead of checking first keeps the
            // uniqueness decision in the database, where it is atomic: two simultaneous
            // signups with the same username cannot both pass a "is it free?" read.
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === "P2002"
            ) {
                const resp: ICode<IAuthLogs> = authLogs.USERNAME_TAKEN;
                const message = formatString(resp.message, { username: data.username });
                authLogger.warn(message, { type: resp.type });

                return new ErrorResponseC(HttpCodes.Conflict.code, resp.type, message);
            }

            return this.genericError(error);
        }
    }

    async executeLogin(data: CredentialsSchema): Promise<ResponseT<{ user: UserPublicT }>> {
        const authenticated = await this.executeAuthenticate(data.username, data.password);
        if (authenticated.status === "error") return authenticated;

        const resp: ICode<IAuthLogs> = authLogs.LOGIN_SUCCESS;
        const message = formatString(resp.message, { username: data.username });
        authLogger.info(message, { type: resp.type });

        return new SuccessResponseC(HttpCodes.OK.code, resp.type, authenticated.data, message);
    }

    async executeAuthenticate(
        username: string,
        password: string
    ): Promise<ResponseT<{ user: UserPublicT }>> {
        try {
            const credentials = await getUserCredentialsByUsername(username);

            // bcrypt.compare against "" is a well-formed call that simply returns false, so an
            // unknown username takes the same code path as a wrong password and answers the
            // same error below.
            const matches = await verifyPassword(password, credentials?.password_hash ?? "");

            if (!credentials || !matches) {
                const resp: ICode<IAuthLogs> = authLogs.INVALID_CREDENTIALS;
                authLogger.warn(`Failed sign-in attempt for "${username}".`, { type: resp.type });
                return new ErrorResponseC(HttpCodes.Unauthorized.code, resp.type, resp.message);
            }

            const user = await getUserByUsername(username);
            if (!user) {
                const resp: ICode<IAuthLogs> = authLogs.INVALID_CREDENTIALS;
                return new ErrorResponseC(HttpCodes.Unauthorized.code, resp.type, resp.message);
            }

            return new SuccessResponseC(
                HttpCodes.OK.code,
                authLogs.LOGIN_SUCCESS.type,
                { user },
                "Authenticated"
            );
        } catch (error) {
            return this.genericError(error);
        }
    }

    async executeGetMe(user: UserPublicT): Promise<ResponseT<{ user: UserPublicT }>> {
        const resp: ICode<IAuthLogs> = authLogs.ME_SUCCESS;
        return new SuccessResponseC(HttpCodes.OK.code, resp.type, { user }, resp.message);
    }

    private genericError(error: unknown): ErrorResponseC {
        const resp: ICode<IAuthLogs> = authLogs.AUTH_GENERIC_ERROR;
        const message = formatString(resp.message, { error: (error as Error).message });
        authLogger.error(message, { type: resp.type });

        return new ErrorResponseC(HttpCodes.InternalServerError.code, resp.type, message, error);
    }
}

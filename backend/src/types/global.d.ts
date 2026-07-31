import type { UserPublicT } from "@/model/user.model";

/**
 * `req.user` is set by the `authUser` middleware and is therefore guaranteed on every route
 * mounted behind it — controllers read `req.user!` rather than re-authenticating.
 */
declare module "express-serve-static-core" {
    interface Request {
        user?: UserPublicT;
    }
}

export {};

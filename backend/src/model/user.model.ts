import { Prisma } from "@prisma/client";
import { db } from "@/model/db";

/**
 * Data access for users. Services call these helpers instead of `db.user.*` directly, so the
 * shape a user is read with lives in one place — in particular, `password_hash` is never in it.
 */

/** Everything a user may see about themselves. Reused everywhere so the hash cannot leak. */
export const UserPublicSelect = Prisma.validator<Prisma.UserSelect>()({
    id: true,
    username: true,
    created_at: true,
});

export type UserPublicT = Prisma.UserGetPayload<{ select: typeof UserPublicSelect }>;

export const getUserById = async (id: string): Promise<UserPublicT | null> =>
    db.user.findUnique({ where: { id }, select: UserPublicSelect });

export const getUserByUsername = async (username: string): Promise<UserPublicT | null> =>
    db.user.findUnique({ where: { username }, select: UserPublicSelect });

/**
 * The only read that returns the hash — used by authentication and nothing else, which is why
 * it is named for its purpose rather than exposing a generic "full user" getter.
 */
export const getUserCredentialsByUsername = async (username: string) =>
    db.user.findUnique({ where: { username }, select: { id: true, password_hash: true } });

export const createUser = async (data: {
    username: string;
    password_hash: string;
}): Promise<UserPublicT> => db.user.create({ data, select: UserPublicSelect });

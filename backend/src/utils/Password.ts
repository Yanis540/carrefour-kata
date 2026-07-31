import bcrypt from "bcrypt";

/**
 * Password hashing.
 *
 * bcrypt salts each hash internally, so the digest is self-contained — no salt column, and two
 * people with the same password never share a digest. `compare` is constant-time, which matters:
 * a plain equality check leaks how many leading bytes matched.
 */

/**
 * Work factor. 10 is bcrypt's usual default (~50 ms per hash on this machine): enough to make
 * offline guessing expensive, cheap enough that a login does not stall a request.
 */
const SALT_ROUNDS = 10;

export const hashPassword = (password: string): Promise<string> =>
    bcrypt.hash(password, SALT_ROUNDS);

export const verifyPassword = (password: string, hash: string): Promise<boolean> =>
    bcrypt.compare(password, hash);

"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Who is signed in, and the credentials every request replays.
 *
 * The backend authenticates with HTTP Basic, which means the client has to keep the username and
 * password and send them on each call — there is no session to hold instead. They are stored as
 * given, and the `Basic` header is encoded at call time by `lib/api.ts`.
 *
 * This is a real trade-off, and it is documented in the README: with a token scheme this store
 * would hold a short-lived JWT and nothing else in the app would change, because `lib/api.ts` is
 * the only file that reads these fields.
 */
export type AuthUserT = {
    id: string;
    username: string;
    created_at: string;
};

export type CredentialsT = {
    username: string;
    password: string;
};

type AuthStateT = {
    user: AuthUserT | null;
    credentials: CredentialsT | null;
    signIn: (user: AuthUserT, credentials: CredentialsT) => void;
    signOut: () => void;
};

/** base64("username:password") — the value sent as `Authorization: Basic …`. */
export const encodeBasicToken = ({ username, password }: CredentialsT): string =>
    typeof window === "undefined"
        ? Buffer.from(`${username}:${password}`).toString("base64")
        : window.btoa(`${username}:${password}`);

export const useAuth = create<AuthStateT>()(
    persist(
        (set) => ({
            user: null,
            credentials: null,
            signIn: (user, credentials) => set({ user, credentials }),
            signOut: () => set({ user: null, credentials: null }),
        }),
        {
            name: "carrefour-auth",
            partialize: (state) => ({ user: state.user, credentials: state.credentials }),
        }
    )
);

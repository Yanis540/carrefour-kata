"use client";

import { useCallback, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/features/auth/lib/api";
import { useAuth, type AuthUserT } from "@/features/auth/stores/use-auth.store";
import type { CredentialsSchema } from "@/features/auth/validators/auth.validator";
import { isUnauthorized } from "@/util/error.handler";
import type { SuccessResponseT } from "@/types/api";

type AuthResponse = SuccessResponseT<{ user: AuthUserT }>;

/**
 * Sign up, then hold on to the credentials that were just accepted — the account is unusable
 * until the client can replay them, since every later request authenticates on its own.
 */
export const useSignUp = () => {
    const signIn = useAuth((state) => state.signIn);

    return useMutation({
        mutationKey: ["auth", "signup"],
        mutationFn: async (credentials: CredentialsSchema) => {
            const response = await api<AuthResponse>("/api/auth/signup", {
                method: "POST",
                body: credentials,
                anonymous: true,
            });
            return response.data.user;
        },
        onSuccess: (user, credentials) => signIn(user, credentials),
    });
};

export const useSignIn = () => {
    const signIn = useAuth((state) => state.signIn);

    return useMutation({
        mutationKey: ["auth", "login"],
        mutationFn: async (credentials: CredentialsSchema) => {
            const response = await api<AuthResponse>("/api/auth/login", {
                method: "POST",
                body: credentials,
                anonymous: true,
            });
            return response.data.user;
        },
        onSuccess: (user, credentials) => signIn(user, credentials),
    });
};

/**
 * Re-validate the stored credentials on load: localStorage may hold an account that no longer
 * exists or a password that has changed. A 401 clears the session, so the user lands on the
 * sign-in screen instead of a chat that fails on every action.
 */
export const useCurrentUser = () => {
    const credentials = useAuth((state) => state.credentials);
    const signOut = useSignOut();

    const { data, isLoading, isError, error } = useQuery({
        queryKey: ["auth", "me", credentials?.username],
        queryFn: async () => {
            const response = await api<AuthResponse>("/api/auth/me");
            return response.data.user;
        },
        enabled: !!credentials,
        retry: false,
        staleTime: 5 * 60 * 1000,
    });

    // In an effect, not in render: signing out updates the store, and a store write during
    // render would re-enter React's render phase.
    useEffect(() => {
        if (isError && isUnauthorized(error)) signOut();
    }, [isError, error, signOut]);

    return { user: data ?? null, isLoading: !!credentials && isLoading };
};

export const useSignOut = () => {
    const signOut = useAuth((state) => state.signOut);
    const queryClient = useQueryClient();

    // Memoised: `useCurrentUser` lists it as an effect dependency, and a fresh identity on every
    // render would re-run that effect forever.
    return useCallback(() => {
        signOut();
        // Drop every cached conversation and message — the next person to sign in on this
        // browser must not see the previous one's chat.
        queryClient.clear();
    }, [signOut, queryClient]);
};

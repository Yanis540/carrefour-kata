"use client";

import type { ReactNode } from "react";
import { AuthLoading } from "@/components/loader/auth-loading";
import { useAuth, useCurrentUser } from "@/features/auth";

/**
 * Re-checks the persisted credentials against the API before anything below renders.
 *
 * localStorage can hold an account that no longer exists or a password that has changed, and
 * with HTTP Basic there is no expiry to notice it. `useCurrentUser` calls `/api/auth/me` and
 * signs out on a 401, so `AuthWrapper` below always decides on a credential that really works.
 */
export function AuthValidator({ children }: { children?: ReactNode }) {
    const credentials = useAuth((state) => state.credentials);
    const { isLoading } = useCurrentUser();

    if (credentials && isLoading) {
        return <AuthLoading message="Signing you in" submessage="Checking your credentials" />;
    }

    return <>{children}</>;
}

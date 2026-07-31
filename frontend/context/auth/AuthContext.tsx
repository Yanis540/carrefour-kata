/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AuthLoading } from "@/components/loader/auth-loading";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/features/auth";
import { AuthValidator } from "./AuthValidator";

interface AuthContextProps {
    children?: ReactNode | ReactNode[];
}

/** Routes that require a signed-in user. */
const protectedRoutes = [
    /^\/$/, // the chat
];

/** Routes that only make sense signed OUT. */
const authRoutes = [
    /^\/login(?:\/.*)?$/,
];

const doesRouteMatch = (routePatterns: RegExp[], currentPath: string) =>
    routePatterns.some((pattern) => pattern.test(currentPath));

export const TIME_TO_WAIT_FOR_REDIRECT = {
    small: 400,
    medium: 800,
} as const;

/**
 * The single place routing and authentication meet.
 *
 * Mounted once from `Context`, so no page carries a guard of its own: adding a route means
 * adding a regex above. Credentials live in localStorage, which the server cannot read, so the
 * decision necessarily happens on the client — hence the `isClient` gate, which also keeps the
 * server-rendered markup and the first client render identical.
 */
function AuthContext({ children }: AuthContextProps) {
    const [isClient, setIsClient] = useState(false);

    useLayoutEffect(() => {
        setIsClient(true);
    }, []);

    if (!isClient) {
        return (
            <div className="flex flex-1 flex-col items-center justify-center p-8">
                <Spinner className="size-6" />
            </div>
        );
    }

    return (
        <AuthValidator>
            <AuthWrapper>{children}</AuthWrapper>
        </AuthValidator>
    );
}

function AuthWrapper({ children }: AuthContextProps) {
    const user = useAuth((state) => state.user);
    const credentials = useAuth((state) => state.credentials);
    const isLoggedIn = !!credentials;

    const router = useRouter();
    const pathname = usePathname();

    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState("");
    const [loadingSubmessage, setLoadingSubmessage] = useState("");

    const isPathnameAProtectedRoute = doesRouteMatch(protectedRoutes, pathname);
    const isPathnameAnAuthRoute = doesRouteMatch(authRoutes, pathname);

    useLayoutEffect(() => {
        // Reset the flag when no branch redirects, so a later navigation is not stuck loading.
        const cleanup = () => setIsLoading(false);

        if (!isLoggedIn) {
            if (isPathnameAProtectedRoute) {
                setIsLoading(true);
                setLoadingMessage("Redirecting");
                setLoadingSubmessage("You need to be signed in to open the chat");
                const timeout = setTimeout(
                    () => router.push("/login"),
                    TIME_TO_WAIT_FOR_REDIRECT.small
                );
                return () => {
                    cleanup();
                    clearTimeout(timeout);
                };
            }
            return cleanup;
        }

        if (isPathnameAnAuthRoute) {
            setIsLoading(true);
            setLoadingMessage("Redirecting…");
            setLoadingSubmessage(
                user ? `Welcome back, ${user.username}` : "Taking you to your conversation"
            );
            const timeout = setTimeout(() => router.push("/"), TIME_TO_WAIT_FOR_REDIRECT.small);
            return () => {
                cleanup();
                clearTimeout(timeout);
            };
        }

        return cleanup;
    }, [isLoggedIn, pathname, user, isPathnameAProtectedRoute, isPathnameAnAuthRoute, router]);

    // Rendered before the redirect fires, so the protected page never flashes its content.
    if (!isLoggedIn && isPathnameAProtectedRoute)
        return <AuthLoading message={loadingMessage} submessage={loadingSubmessage} />;
    if (isLoggedIn && isPathnameAnAuthRoute)
        return <AuthLoading message={loadingMessage} submessage={loadingSubmessage} />;
    if (isLoading) return <AuthLoading message={loadingMessage} submessage={loadingSubmessage} />;

    return <>{children}</>;
}

export default AuthContext;

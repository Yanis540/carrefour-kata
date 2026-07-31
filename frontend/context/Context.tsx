"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import AuthContext from "./auth/AuthContext";

/**
 * Every client-side provider, mounted once from the root layout.
 *
 * The QueryClient is created in state rather than at module scope: a module-level client would
 * be shared across requests on the server and leak one user's cache into another's render.
 */
export default function Context({ children }: { children: ReactNode }) {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        refetchOnWindowFocus: false,
                        // Credentials can stop working server-side; retrying a 401 only delays
                        // the sign-out the user needs to see.
                    },
                },
            })
    );

    return (
        <QueryClientProvider client={queryClient}>
            <AuthContext>{children}</AuthContext>
            {/* Bottom-right: a top toast sits on the navbar and hides the account controls. */}
            <Toaster richColors position="bottom-right" />
        </QueryClientProvider>
    );
}

"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
    credentialsSchema,
    type CredentialsSchema,
} from "@/features/auth/validators/auth.validator";
import { errorMessage } from "@/util/error.handler";
import { useSignIn, useSignUp } from "./use-auth.api";

export type AuthModeT = "signin" | "signup";

/**
 * Everything the sign-in screen needs, in one hook: the form, the active mode, and the single
 * submit handler. The component that consumes it holds no state of its own.
 */
export const useAuthForm = (initialMode: AuthModeT = "signin") => {
    const [mode, setMode] = useState<AuthModeT>(initialMode);

    const form = useForm<CredentialsSchema>({
        resolver: zodResolver(credentialsSchema),
        defaultValues: { username: "", password: "" },
        mode: "onSubmit",
    });

    const signIn = useSignIn();
    const signUp = useSignUp();
    const active = mode === "signin" ? signIn : signUp;

    const submit = form.handleSubmit(async (values) => {
        try {
            const user = await active.mutateAsync(values);
            toast.success(
                mode === "signin" ? `Welcome back, ${user.username}` : `Welcome, ${user.username}`
            );
        } catch (error) {
            // Shown on the password field rather than as a toast: a wrong credential is a form
            // problem, and the message belongs next to the input that caused it.
            form.setError("password", { message: errorMessage(error, "Could not sign you in.") });
        }
    });

    const toggleMode = () => {
        setMode((current) => (current === "signin" ? "signup" : "signin"));
        form.clearErrors();
    };

    return { form, mode, toggleMode, submit, isPending: active.isPending };
};

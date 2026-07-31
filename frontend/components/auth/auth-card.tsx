"use client";

import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useAuthForm } from "@/features/auth";

/**
 * The screen shown to anyone who is not signed in. Sign-in and sign-up are the same form —
 * the backend takes the same two fields for both — so switching modes only changes the label.
 */
export function AuthCard() {
    const { form, mode, toggleMode, submit, isPending } = useAuthForm();
    const { errors } = form.formState;
    const isSignIn = mode === "signin";

    return (
        <div className="flex flex-1 items-center justify-center px-4 py-10">
            <Card className="animate-in fade-in slide-in-from-bottom-4 w-full max-w-sm duration-500">
                <CardHeader className="items-center text-center">
                    <div className="bg-primary text-primary-foreground mx-auto mb-2 flex size-11 items-center justify-center rounded-xl">
                        <Bot className="size-5" aria-hidden />
                    </div>
                    <CardTitle>{isSignIn ? "Welcome back" : "Create your account"}</CardTitle>
                    <CardDescription>
                        {isSignIn
                            ? "Sign in to pick up your conversation."
                            : "Pick a username and a password to start chatting."}
                    </CardDescription>
                </CardHeader>

                <CardContent>
                    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
                        <Field data-invalid={!!errors.username}>
                            <FieldLabel htmlFor="username">Username</FieldLabel>
                            <Input
                                id="username"
                                autoComplete="username"
                                autoFocus
                                placeholder="alice"
                                aria-invalid={!!errors.username}
                                {...form.register("username")}
                            />
                            {errors.username && <FieldError>{errors.username.message}</FieldError>}
                        </Field>

                        <Field data-invalid={!!errors.password}>
                            <FieldLabel htmlFor="password">Password</FieldLabel>
                            <Input
                                id="password"
                                type="password"
                                autoComplete={isSignIn ? "current-password" : "new-password"}
                                placeholder="at least 8 characters"
                                aria-invalid={!!errors.password}
                                {...form.register("password")}
                            />
                            {errors.password && <FieldError>{errors.password.message}</FieldError>}
                        </Field>

                        <Button type="submit" disabled={isPending} className="mt-1 w-full">
                            {isPending && <Spinner />}
                            {isSignIn ? "Sign in" : "Create account"}
                        </Button>
                    </form>
                </CardContent>

                <CardFooter className="justify-center">
                    <p className="text-muted-foreground text-sm">
                        {isSignIn ? "No account yet?" : "Already have an account?"}{" "}
                        <Button
                            type="button"
                            variant="link"
                            className="h-auto p-0"
                            onClick={toggleMode}
                        >
                            {isSignIn ? "Create one" : "Sign in"}
                        </Button>
                    </p>
                </CardFooter>
            </Card>
        </div>
    );
}

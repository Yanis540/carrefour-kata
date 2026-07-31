"use client";

import { Bot, LogOut } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth, useSignOut } from "@/features/auth";

export function Navbar() {
    const user = useAuth((state) => state.user);
    const signOut = useSignOut();

    return (
        <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-sm">
            <div className="mx-auto flex h-14 w-full max-w-3xl items-center gap-3 px-4">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Bot className="size-4" aria-hidden />
                </div>

                <div className="flex min-w-0 flex-col">
                    <span className="text-sm leading-none font-semibold">Support</span>
                    <span className="text-muted-foreground text-xs leading-none">
                        Answers in seconds
                    </span>
                </div>

                <Badge variant="secondary" className="ml-1 gap-1.5">
                    <span className="relative flex size-1.5">
                        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                        <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                    </span>
                    Online
                </Badge>

                {user && (
                    <div className="ml-auto flex items-center gap-2">
                        <Avatar className="size-8">
                            <AvatarFallback className="text-xs font-medium uppercase">
                                {user.username.slice(0, 2)}
                            </AvatarFallback>
                        </Avatar>
                        <span className="hidden text-sm font-medium sm:inline">
                            {user.username}
                        </span>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={signOut}
                            aria-label="Sign out"
                            title="Sign out"
                        >
                            <LogOut className="size-4" />
                        </Button>
                    </div>
                )}
            </div>
        </header>
    );
}

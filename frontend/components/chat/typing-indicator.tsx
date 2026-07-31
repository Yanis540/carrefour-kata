"use client";

import { Bot } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

/**
 * The three bouncing dots shown while the bot composes.
 *
 * The staggered delays are what make it read as "thinking" rather than as a loading spinner —
 * it occupies the same place in the thread that the answer will.
 */
export function TypingIndicator() {
    return (
        <div className="animate-in fade-in slide-in-from-left-4 flex w-full items-end gap-2 duration-300">
            <Avatar className="size-7 shrink-0">
                <AvatarFallback className="bg-primary text-primary-foreground">
                    <Bot className="size-3.5" aria-hidden />
                </AvatarFallback>
            </Avatar>

            <div
                className="bg-muted flex items-center gap-1 rounded-2xl rounded-bl-sm px-4 py-3"
                role="status"
                aria-label="The assistant is typing"
            >
                {[0, 150, 300].map((delay) => (
                    <span
                        key={delay}
                        className="bg-muted-foreground/60 size-1.5 animate-bounce rounded-full"
                        style={{ animationDelay: `${delay}ms`, animationDuration: "1s" }}
                    />
                ))}
            </div>
        </div>
    );
}

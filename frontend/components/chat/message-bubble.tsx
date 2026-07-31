"use client";

import { Bot } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { MessageSenderT } from "@/types/api";

type MessageBubbleProps = {
    sender: MessageSenderT;
    content: string;
    createdAt?: string;
    /** Sent but not yet acknowledged by the server — rendered faded. */
    pending?: boolean;
    initials?: string;
};

const formatTime = (iso?: string) =>
    iso
        ? new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
        : "";

export function MessageBubble({
    sender,
    content,
    createdAt,
    pending,
    initials = "ME",
}: MessageBubbleProps) {
    const isUser = sender === "USER";

    return (
        <div
            className={cn(
                "flex w-full items-end gap-2",
                // Each bubble slides in from its own side, so the direction of the animation
                // reinforces who is speaking.
                "animate-in fade-in duration-300",
                isUser ? "slide-in-from-right-4 flex-row-reverse" : "slide-in-from-left-4"
            )}
        >
            <Avatar className="size-7 shrink-0">
                <AvatarFallback
                    className={cn(
                        "text-[10px] font-semibold uppercase",
                        !isUser && "bg-primary text-primary-foreground"
                    )}
                >
                    {isUser ? initials : <Bot className="size-3.5" aria-hidden />}
                </AvatarFallback>
            </Avatar>

            <div className={cn("flex max-w-[78%] flex-col gap-1", isUser && "items-end")}>
                <div
                    className={cn(
                        "rounded-2xl px-3.5 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap transition-opacity",
                        isUser
                            ? "bg-primary text-primary-foreground rounded-br-sm"
                            : "bg-muted rounded-bl-sm",
                        pending && "opacity-60"
                    )}
                >
                    {content}
                </div>
                <span className="text-muted-foreground px-1 text-[10px]">
                    {pending ? "Sending…" : formatTime(createdAt)}
                </span>
            </div>
        </div>
    );
}

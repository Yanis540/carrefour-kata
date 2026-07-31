"use client";

import { useCallback, useEffect, useRef } from "react";
import { MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type { MessageT } from "@/types/api";
import type { PendingMessageT } from "@/features/conversation";
import { MessageBubble } from "./message-bubble";
import { QuickReplies } from "./quick-replies";
import { TypingIndicator } from "./typing-indicator";

type MessageListProps = {
    messages: MessageT[];
    pending: PendingMessageT | null;
    isReplying: boolean;
    isLoading: boolean;
    isEmpty: boolean;
    hasOlder: boolean;
    isLoadingOlder: boolean;
    onLoadOlder: () => void;
    onSuggestion: (text: string) => void;
    initials: string;
};

const SUGGESTIONS = ["How much does it cost?", "What features do you offer?", "help"];

export function MessageList({
    messages,
    pending,
    isReplying,
    isLoading,
    isEmpty,
    hasOlder,
    isLoadingOlder,
    onLoadOlder,
    onSuggestion,
    initials,
}: MessageListProps) {
    const scrollerRef = useRef<HTMLDivElement>(null);
    const latest = messages.at(-1);

    const scrollToBottom = useCallback((behavior: ScrollBehavior) => {
        const scroller = scrollerRef.current;
        if (!scroller) return;
        // In a rAF: the effect runs after commit but before the browser has laid the new
        // bubbles out, so `scrollHeight` read synchronously would still be the old one.
        requestAnimationFrame(() =>
            scroller.scrollTo({ top: scroller.scrollHeight, behavior })
        );
    }, []);

    // Keyed on the newest message's id, not on `messages.length`: loading OLDER pages also
    // changes the length, and jumping to the bottom is the opposite of what someone reading
    // back through history wants.
    useEffect(() => {
        scrollToBottom("smooth");
    }, [latest?.id, pending, isReplying, scrollToBottom]);

    // Opening a conversation lands at the end of it, with no visible scroll animation.
    useEffect(() => {
        if (!isLoading) scrollToBottom("auto");
    }, [isLoading, scrollToBottom]);

    if (isLoading) {
        return (
            <div className="flex flex-1 flex-col gap-4 p-4">
                {[0, 1, 2].map((row) => (
                    <div
                        key={row}
                        className={row % 2 === 0 ? "flex gap-2" : "flex flex-row-reverse gap-2"}
                    >
                        <Skeleton className="size-7 shrink-0 rounded-full" />
                        <Skeleton className="h-12 w-52 rounded-2xl" />
                    </div>
                ))}
            </div>
        );
    }

    if (isEmpty) {
        return (
            <div className="flex flex-1 items-center justify-center p-4">
                <Empty className="animate-in fade-in duration-500">
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <MessageSquareText />
                        </EmptyMedia>
                        <EmptyTitle>Ask me anything</EmptyTitle>
                        <EmptyDescription>
                            I answer from a catalogue of support topics — pricing, features,
                            delivery, returns and more.
                        </EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                        <div className="flex flex-wrap justify-center gap-2">
                            {SUGGESTIONS.map((suggestion) => (
                                <Button
                                    key={suggestion}
                                    variant="outline"
                                    size="sm"
                                    onClick={() => onSuggestion(suggestion)}
                                >
                                    {suggestion}
                                </Button>
                            ))}
                        </div>
                    </EmptyContent>
                </Empty>
            </div>
        );
    }

    return (
        /* The one scroll container in the app. `min-h-0` is what lets it shrink inside the flex
           column instead of pushing the composer off-screen. */
        <div ref={scrollerRef} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
            {hasOlder && (
                <div className="flex justify-center">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onLoadOlder}
                        disabled={isLoadingOlder}
                    >
                        {isLoadingOlder && <Spinner />}
                        Load older messages
                    </Button>
                </div>
            )}

            {messages.map((message) => (
                <MessageBubble
                    key={message.id}
                    sender={message.sender}
                    content={message.content}
                    createdAt={message.created_at}
                    initials={initials}
                />
            ))}

            {/* Only the newest answer offers its follow-ups: older chips have already been
                answered, and rendering them all would bury the conversation in buttons. */}
            {!pending && !isReplying && latest?.sender === "SYSTEM" && (
                <QuickReplies suggestions={latest.suggestions} onSelect={onSuggestion} />
            )}

            {pending && (
                <MessageBubble sender="USER" content={pending.content} pending initials={initials} />
            )}
            {isReplying && <TypingIndicator />}
        </div>
    );
}

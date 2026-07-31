"use client";

import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from "@/components/ui/empty";
import { useAuth } from "@/features/auth";
import { useChat } from "@/features/conversation";
import { ChatComposer } from "./chat-composer";
import { MessageList } from "./message-list";

/**
 * The chat screen. It consumes exactly one hook and owns no state — everything below it is
 * presentational.
 */
export function ChatView() {
    const user = useAuth((state) => state.user);
    const chat = useChat();

    if (chat.isError) {
        return (
            <div className="flex flex-1 items-center justify-center p-4">
                <Empty>
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <AlertCircle />
                        </EmptyMedia>
                        <EmptyTitle>We could not load your conversation</EmptyTitle>
                        <EmptyDescription>
                            The API may be down. Check that it is running on port 4000, then try
                            again.
                        </EmptyDescription>
                    </EmptyHeader>
                    <Button onClick={() => window.location.reload()}>Retry</Button>
                </Empty>
            </div>
        );
    }

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <MessageList
                messages={chat.messages}
                pending={chat.pending}
                isReplying={chat.isReplying}
                isLoading={chat.isLoading}
                isEmpty={chat.isEmpty}
                hasOlder={!!chat.hasOlder}
                isLoadingOlder={chat.isLoadingOlder}
                onLoadOlder={() => chat.loadOlder()}
                onSuggestion={chat.send}
                initials={user?.username.slice(0, 2) ?? "ME"}
            />

            <ChatComposer
                onSend={chat.send}
                disabled={chat.isLoading || !chat.conversation}
                isSending={chat.isReplying}
            />
        </div>
    );
}

"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupTextarea } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/** Mirrors the backend's `MESSAGE_MAX_LENGTH`. */
const MAX_LENGTH = 1000;

type ChatComposerProps = {
    onSend: (content: string) => void;
    disabled?: boolean;
    isSending?: boolean;
};

export function ChatComposer({ onSend, disabled, isSending }: ChatComposerProps) {
    const [value, setValue] = useState("");

    const trimmed = value.trim();
    const tooLong = trimmed.length > MAX_LENGTH;
    const canSend = trimmed.length > 0 && !tooLong && !disabled && !isSending;

    const submit = (event?: FormEvent) => {
        event?.preventDefault();
        if (!canSend) return;
        onSend(trimmed);
        setValue("");
    };

    // Enter sends, Shift+Enter breaks the line — the convention every chat client uses.
    // preventDefault matters: without it the keydown's default action inserts a newline AFTER
    // the send has cleared the field, leaving a stray "\n" behind.
    const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            submit();
        }
    };

    return (
        <form onSubmit={submit} className="bg-background/80 border-t p-3 backdrop-blur-sm">
            <InputGroup className={cn(tooLong && "border-destructive")}>
                <InputGroupTextarea
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder="Ask about pricing, features, delivery…"
                    aria-label="Your message"
                    disabled={disabled}
                    rows={1}
                    className="max-h-32"
                />
                <InputGroupAddon align="inline-end">
                    <Button
                        type="submit"
                        size="icon"
                        className="size-8 rounded-full transition-transform active:scale-90"
                        disabled={!canSend}
                        aria-label="Send message"
                    >
                        {isSending ? <Spinner /> : <SendHorizontal className="size-4" />}
                    </Button>
                </InputGroupAddon>
            </InputGroup>

            <div className="text-muted-foreground mt-1.5 flex justify-between px-1 text-[11px]">
                <span>Enter to send · Shift+Enter for a new line</span>
                {/* Only shown once it matters, so the counter is a warning rather than noise. */}
                {trimmed.length > MAX_LENGTH * 0.8 && (
                    <span className={cn(tooLong && "text-destructive font-medium")}>
                        {trimmed.length}/{MAX_LENGTH}
                    </span>
                )}
            </div>
        </form>
    );
}

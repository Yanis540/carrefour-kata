"use client";

import { Button } from "@/components/ui/button";

type QuickRepliesProps = {
    suggestions: string[];
    onSelect: (suggestion: string) => void;
    disabled?: boolean;
};

/**
 * The follow-up chips under the bot's latest answer.
 *
 * A keyword bot is only as useful as the user's guesses about what it understands, so the
 * answer carries the next questions it can actually answer. Tapping one sends it as an ordinary
 * message — the same path as typing — which is why the backend verifies at boot that every
 * suggestion resolves to a real rule.
 *
 * Rendered only under the *last* message: older chips are answered history, and showing them
 * all would turn the thread into a wall of buttons.
 */
export function QuickReplies({ suggestions, onSelect, disabled }: QuickRepliesProps) {
    if (suggestions.length === 0) return null;

    return (
        <div className="flex flex-wrap gap-2 pl-9" role="group" aria-label="Suggested questions">
            {suggestions.map((suggestion, index) => (
                <Button
                    key={suggestion}
                    variant="outline"
                    size="sm"
                    disabled={disabled}
                    onClick={() => onSelect(suggestion)}
                    // Staggered so the options appear to unfold after the answer rather than
                    // landing on top of it.
                    style={{ animationDelay: `${index * 60}ms` }}
                    className="animate-in fade-in slide-in-from-bottom-2 h-auto rounded-full py-1.5 text-xs font-normal duration-300 fill-mode-backwards"
                >
                    {suggestion}
                </Button>
            ))}
        </div>
    );
}

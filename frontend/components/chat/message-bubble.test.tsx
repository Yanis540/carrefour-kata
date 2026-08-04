/**
 * @jest-environment jsdom
 */
import { render, screen } from "@testing-library/react";
import { MessageBubble } from "./message-bubble";

describe("MessageBubble", () => {
    test("🟢 shows the message text and its time", () => {
        render(
            <MessageBubble
                sender="SYSTEM"
                content="Our pricing starts at $9.99/month."
                createdAt="2026-07-31T12:34:00.000Z"
            />
        );

        expect(screen.getByText("Our pricing starts at $9.99/month.")).toBeInTheDocument();
        // The exact string depends on the runner's locale/zone — hours:minutes is the contract.
        expect(screen.getByText(/\d{1,2}:\d{2}/)).toBeInTheDocument();
    });

    test("🟢 a pending message reads as sending, not as sent", () => {
        render(<MessageBubble sender="USER" content="hello" pending initials="YA" />);

        expect(screen.getByText("Sending…")).toBeInTheDocument();
    });

    test("🟢 the user's bubble carries their initials; the bot's does not", () => {
        const { rerender } = render(
            <MessageBubble sender="USER" content="hi" initials="YA" />
        );
        expect(screen.getByText("YA")).toBeInTheDocument();

        rerender(<MessageBubble sender="SYSTEM" content="hi" initials="YA" />);
        expect(screen.queryByText("YA")).not.toBeInTheDocument();
    });
});

/**
 * @jest-environment jsdom
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChatComposer } from "./chat-composer";

/**
 * The composer holds the send rules a user actually feels: what Enter does, when the button is
 * live, and where the hard length limit kicks in. Pure props in, callbacks out — no API.
 */

const composer = () => screen.getByRole("textbox", { name: "Your message" });
const sendButton = () => screen.getByRole("button", { name: "Send message" });

describe("ChatComposer", () => {
    test("🟢 Enter sends the trimmed message and clears the field", async () => {
        const user = userEvent.setup();
        const onSend = jest.fn();
        render(<ChatComposer onSend={onSend} />);

        await user.type(composer(), "  hello there  {Enter}");

        expect(onSend).toHaveBeenCalledTimes(1);
        expect(onSend).toHaveBeenCalledWith("hello there");
        expect(composer()).toHaveValue("");
    });

    test("🟢 Shift+Enter makes a new line instead of sending", async () => {
        const user = userEvent.setup();
        const onSend = jest.fn();
        render(<ChatComposer onSend={onSend} />);

        await user.type(composer(), "first{Shift>}{Enter}{/Shift}second");

        expect(onSend).not.toHaveBeenCalled();
        expect(composer()).toHaveValue("first\nsecond");
    });

    test("🔴 an empty or whitespace-only message cannot be sent", async () => {
        const user = userEvent.setup();
        const onSend = jest.fn();
        render(<ChatComposer onSend={onSend} />);

        expect(sendButton()).toBeDisabled();
        await user.type(composer(), "   {Enter}");

        expect(onSend).not.toHaveBeenCalled();
    });

    test("🔴 a message over the limit blocks sending and shows the counter", async () => {
        const user = userEvent.setup();
        const onSend = jest.fn();
        render(<ChatComposer onSend={onSend} />);

        // Paste, not type: typing 1001 characters key-by-key is pointlessly slow.
        await user.click(composer());
        await user.paste("x".repeat(1001));

        expect(sendButton()).toBeDisabled();
        expect(screen.getByText("1001/1000")).toBeInTheDocument();

        await user.type(composer(), "{Enter}");
        expect(onSend).not.toHaveBeenCalled();
    });

    test("🔴 while a reply is pending the composer does not double-send", async () => {
        const user = userEvent.setup();
        const onSend = jest.fn();
        render(<ChatComposer onSend={onSend} isSending />);

        await user.type(composer(), "hello{Enter}");

        expect(onSend).not.toHaveBeenCalled();
    });

    test("🟢 clicking the send button works like Enter", async () => {
        const user = userEvent.setup();
        const onSend = jest.fn();
        render(<ChatComposer onSend={onSend} />);

        await user.type(composer(), "via the button");
        await user.click(sendButton());

        expect(onSend).toHaveBeenCalledWith("via the button");
    });
});

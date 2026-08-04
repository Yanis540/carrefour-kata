/**
 * @jest-environment jsdom
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QuickReplies } from "./quick-replies";

describe("QuickReplies", () => {
    const suggestions = ["How much does it cost?", "Talk to a human"];

    test("🟢 renders one button per suggestion, grouped for assistive tech", () => {
        render(<QuickReplies suggestions={suggestions} onSelect={jest.fn()} />);

        const group = screen.getByRole("group", { name: "Suggested questions" });
        expect(group).toBeInTheDocument();
        for (const text of suggestions) {
            expect(screen.getByRole("button", { name: text })).toBeInTheDocument();
        }
    });

    test("🟢 tapping a chip sends its exact wording — a chip IS a message", async () => {
        const user = userEvent.setup();
        const onSelect = jest.fn();
        render(<QuickReplies suggestions={suggestions} onSelect={onSelect} />);

        await user.click(screen.getByRole("button", { name: "Talk to a human" }));

        expect(onSelect).toHaveBeenCalledTimes(1);
        expect(onSelect).toHaveBeenCalledWith("Talk to a human");
    });

    test("🔴 no suggestions renders nothing at all — not an empty group", () => {
        const { container } = render(<QuickReplies suggestions={[]} onSelect={jest.fn()} />);

        expect(container).toBeEmptyDOMElement();
    });

    test("🔴 disabled chips do not fire", async () => {
        const user = userEvent.setup();
        const onSelect = jest.fn();
        render(<QuickReplies suggestions={suggestions} onSelect={onSelect} disabled />);

        await user.click(screen.getByRole("button", { name: suggestions[0]! }));

        expect(onSelect).not.toHaveBeenCalled();
    });
});

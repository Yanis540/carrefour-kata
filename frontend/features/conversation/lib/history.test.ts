import type { InfiniteData } from "@tanstack/react-query";
import type { MessageT } from "@/types/api";
import {
    prependExchange,
    toChronological,
    type MessagesPageT,
    type SendMessageResultT,
} from "./history";

/**
 * The API returns history newest-first and the chat renders it oldest-first. These two
 * functions are the whole of that translation, plus the optimistic merge that keeps a sent
 * message on screen while the answer is still in flight.
 */

const message = (id: string, sender: MessageT["sender"] = "USER"): MessageT => ({
    id,
    conversation_id: "conversation-1",
    sender,
    content: `content-${id}`,
    matched_rule_id: null,
    suggestions: [],
    created_at: "2026-07-31T12:00:00.000Z",
});

/** A page as the API sends it: newest message first. */
const page = (messages: MessageT[], over: Partial<MessagesPageT["data"]["pagination"]> = {}): MessagesPageT => ({
    status: "success",
    type: "GET_MESSAGES_SUCCESS",
    message: "ok",
    data: {
        messages,
        pagination: {
            page: 1,
            limit: 30,
            total: messages.length,
            totalSelected: messages.length,
            totalPages: 1,
            ...over,
        },
    },
});

const ids = (messages: MessageT[]) => messages.map((m) => m.id);

describe("toChronological", () => {
    test("🟢 flips a newest-first page into oldest-first, newest last", () => {
        const newestFirst = page([message("m3"), message("m2"), message("m1")]);

        expect(ids(toChronological([newestFirst]))).toEqual(["m1", "m2", "m3"]);
    });

    test("🟢 an older page prepends history instead of interleaving it", () => {
        // Page 1 is the newest slice; page 2 is what came before it.
        const newest = page([message("m4"), message("m3")]);
        const older = page([message("m2"), message("m1")]);

        expect(ids(toChronological([newest, older]))).toEqual(["m1", "m2", "m3", "m4"]);
    });

    test("🟢 handles no pages and an empty page", () => {
        expect(toChronological([])).toEqual([]);
        expect(toChronological([page([])])).toEqual([]);
    });
});

describe("prependExchange", () => {
    const result: SendMessageResultT = {
        user_message: message("sent", "USER"),
        system_message: message("answer", "SYSTEM"),
    };

    const cached = (pages: MessagesPageT[]): InfiniteData<MessagesPageT> => ({
        pages,
        pageParams: pages.map((_, index) => index + 1),
    });

    test("🟢 puts the pair at the front of page 1, so it renders as user then answer", () => {
        const merged = prependExchange(cached([page([message("m1")])]), result);

        // Stored newest-first…
        expect(ids(merged!.pages[0]!.data.messages)).toEqual(["answer", "sent", "m1"]);
        // …which is what makes the rendered order correct.
        expect(ids(toChronological(merged!.pages))).toEqual(["m1", "sent", "answer"]);
    });

    test("🟢 counts the two new rows in the pagination", () => {
        const merged = prependExchange(
            cached([page([message("m1")], { total: 40, limit: 30, totalPages: 2 })]),
            result
        );

        const { pagination } = merged!.pages[0]!.data;
        expect(pagination.total).toBe(42);
        expect(pagination.totalSelected).toBe(3);
        expect(pagination.totalPages).toBe(2); // ceil(42 / 30)
    });

    test("🟢 leaves older pages untouched", () => {
        const older = page([message("m1")]);
        const merged = prependExchange(cached([page([message("m2")]), older]), result);

        expect(merged!.pages).toHaveLength(2);
        expect(merged!.pages[1]).toBe(older);
    });

    test("🟢 does not mutate the cache it was given", () => {
        const previous = cached([page([message("m1")])]);
        prependExchange(previous, result);

        expect(ids(previous.pages[0]!.data.messages)).toEqual(["m1"]);
    });

    test("🔴 returns the input untouched when there is nothing cached to merge into", () => {
        // The caller falls back to a refetch in this case rather than dropping the exchange.
        expect(prependExchange(undefined, result)).toBeUndefined();
        expect(prependExchange(cached([]), result)).toEqual(cached([]));
    });
});

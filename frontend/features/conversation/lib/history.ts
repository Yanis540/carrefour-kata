import type { InfiniteData } from "@tanstack/react-query";
import type { MessageT, PaginationResultT, SuccessResponseT } from "@/types/api";

/**
 * The two pieces of message-history logic that are easy to get wrong, kept as pure functions
 * outside the hooks so they can be reasoned about — and tested — without a renderer.
 *
 * Both exist because the API and the screen want opposite orders: the API returns the **newest**
 * messages first (page 1 is what was just said, and each next page walks further back in time),
 * while a chat window reads oldest at the top.
 */

export type MessagesPageT = SuccessResponseT<{
    messages: MessageT[];
    pagination: PaginationResultT;
}>;

export type SendMessageResultT = {
    user_message: MessageT;
    system_message: MessageT;
};

/**
 * Flatten the loaded pages into the order the chat renders: oldest first, newest last.
 *
 * Pages arrive newest-first *and* each page's contents are newest-first, so one flatten plus one
 * reverse is enough — and it is why loading an older page prepends history instead of
 * interleaving it.
 */
export const toChronological = (pages: MessagesPageT[]): MessageT[] =>
    pages.flatMap((page) => page.data.messages).reverse();

/**
 * Put a freshly sent exchange at the front of page 1.
 *
 * `POST /messages` already returns both rows, so the history never needs a follow-up read. That
 * matters on a slow connection: re-fetching meant the optimistic bubble was cleared while the
 * real rows were still in flight, and the message the user had just sent visibly disappeared.
 *
 * The pair goes in newest-first order (system, then user) because page 1 is newest-first — which
 * is what makes {@link toChronological} render it as *user, then answer*.
 *
 * Returns `previous` untouched when there is no cached page to merge into; the caller falls back
 * to a refetch in that case.
 */
export const prependExchange = (
    previous: InfiniteData<MessagesPageT> | undefined,
    result: SendMessageResultT
): InfiniteData<MessagesPageT> | undefined => {
    if (!previous || previous.pages.length === 0) return previous;

    const [newest, ...older] = previous.pages;
    const messages = [result.system_message, result.user_message, ...newest!.data.messages];
    const total = newest!.data.pagination.total + 2;

    return {
        ...previous,
        pages: [
            {
                ...newest!,
                data: {
                    messages,
                    pagination: {
                        ...newest!.data.pagination,
                        total,
                        totalSelected: messages.length,
                        totalPages: Math.max(
                            1,
                            Math.ceil(total / newest!.data.pagination.limit)
                        ),
                    },
                },
            },
            ...older,
        ],
    };
};

import { z } from "zod";

/** Shared by every paginated endpoint, so page/limit mean the same thing across the API. */

export const DEFAULT_PAGINATION = { page: 1, limit: 30 } as const;

export const paginationSchema = z.object({
    // Query strings are text — coerce, then validate, so `?page=abc` is a 400 and not a NaN.
    page: z.coerce.number().int().min(1).default(DEFAULT_PAGINATION.page),
    limit: z.coerce.number().int().min(1).max(100).default(DEFAULT_PAGINATION.limit),
});

export type PaginationSchema = z.infer<typeof paginationSchema>;

export const createPaginationResult = ({
    page,
    limit,
    total,
    totalSelected,
}: {
    page: number;
    limit: number;
    total: number;
    totalSelected: number;
}): PaginationResultT => ({
    page,
    limit,
    total,
    totalSelected,
    totalPages: Math.max(1, Math.ceil(total / limit)),
});

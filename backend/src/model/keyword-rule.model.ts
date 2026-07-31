import { Prisma } from "@prisma/client";
import { db } from "@/model/db";

/** Data access for the keyword catalogue the chatbot answers from. */

export const KeywordRuleSelect = Prisma.validator<Prisma.KeywordRuleSelect>()({
    id: true,
    slug: true,
    keywords: true,
    response: true,
    suggestions: true,
    priority: true,
    is_fallback: true,
    enabled: true,
});

export type KeywordRuleT = Prisma.KeywordRuleGetPayload<{ select: typeof KeywordRuleSelect }>;

/**
 * Every enabled rule, fallback included.
 *
 * The whole catalogue is fetched in one query and matched in memory: it is a couple of dozen
 * rows, and doing the matching in SQL would push the answer-selection logic — the actual domain
 * of this kata — into the database where it cannot be unit-tested.
 */
export const getEnabledRules = async (): Promise<KeywordRuleT[]> =>
    db.keywordRule.findMany({
        where: { enabled: true },
        orderBy: [{ priority: "desc" }, { slug: "asc" }],
        select: KeywordRuleSelect,
    });

export const upsertKeywordRule = async (
    rule: Prisma.KeywordRuleCreateInput
): Promise<KeywordRuleT> =>
    db.keywordRule.upsert({
        where: { slug: rule.slug },
        create: rule,
        update: {
            keywords: rule.keywords,
            response: rule.response,
            suggestions: rule.suggestions,
            priority: rule.priority,
            is_fallback: rule.is_fallback,
            enabled: rule.enabled,
        },
        select: KeywordRuleSelect,
    });

export const countKeywordRules = async (): Promise<number> => db.keywordRule.count();

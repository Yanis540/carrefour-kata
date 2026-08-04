import { describe, expect, test } from "vitest";
import type { KeywordRuleT } from "@/model/keyword-rule.model";
import { KEYWORD_RULES } from "@/model/seed/keyword-rules";
import { matchRule } from "@/services/conversation/service/strategies/keyword.matcher";

/**
 * Invariants over the catalogue that actually ships.
 *
 * A quick reply is sent as an ordinary message, so its *wording* — not its intent — decides
 * what comes back. Running the real matcher over every seeded suggestion is what turns that
 * from a silent product bug into a failing build. `System.Start()` performs the same check and
 * warns; here it stops the commit.
 *
 * Imported from `seed/keyword-rules` rather than the `seed/index` barrel, which would pull in
 * the Prisma client for no reason.
 */

/** The catalogue as the matcher will see it once seeded. */
const rules: KeywordRuleT[] = KEYWORD_RULES.map((rule) => ({
    id: rule.slug,
    slug: rule.slug,
    keywords: [...rule.keywords],
    response: rule.response,
    suggestions: [...(rule.suggestions ?? [])],
    priority: rule.priority,
    is_fallback: rule.is_fallback ?? false,
    enabled: true,
}));

const suggestions = rules.flatMap((rule) =>
    rule.suggestions.map((text) => ({ offeredBy: rule.slug, text }))
);

describe("keyword catalogue", () => {
    test("🟢 has exactly one fallback rule, and it matches on no keywords", () => {
        const fallbacks = rules.filter((rule) => rule.is_fallback);

        expect(fallbacks).toHaveLength(1);
        expect(fallbacks[0]!.keywords).toEqual([]);
    });

    test("🟢 slugs are unique — the seed upserts on them", () => {
        const slugs = rules.map((rule) => rule.slug);
        expect(new Set(slugs).size).toBe(slugs.length);
    });

    test("🟢 every rule answers something", () => {
        for (const rule of rules) expect(rule.response.trim().length).toBeGreaterThan(0);
    });

    test("🟢 the catalogue actually offers quick replies", () => {
        // Without this, the two suggestion tests below would pass on an empty list.
        expect(suggestions.length).toBeGreaterThan(10);
    });

    test("🟢 every quick reply resolves to a rule instead of hitting the fallback", () => {
        const dangling = suggestions
            .filter(({ text }) => matchRule(text, rules) === null)
            .map(({ offeredBy, text }) => `${offeredBy} → "${text}"`);

        expect(dangling).toEqual([]);
    });

    test("🟢 no quick reply answers with the rule that offered it", () => {
        // A self-loop repeats the same answer and the conversation goes nowhere.
        const loops = suggestions
            .filter(({ offeredBy, text }) => matchRule(text, rules)?.slug === offeredBy)
            .map(({ offeredBy, text }) => `${offeredBy} → "${text}"`);

        expect(loops).toEqual([]);
    });

    test("🟢 the catalogue's own overlaps resolve to the specific intent", () => {
        // These two are why `priority` exists; both messages match two rules.
        expect(matchRule("I want to cancel my subscription", rules)?.slug).toBe("cancel");
        expect(matchRule("my order arrived damaged", rules)?.slug).toBe("returns");
    });
});

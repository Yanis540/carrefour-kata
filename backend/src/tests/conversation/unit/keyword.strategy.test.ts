import { describe, expect, test } from "vitest";
import type { KeywordRuleT } from "@/model/keyword-rule.model";
import { KeywordStrategy } from "@/services/conversation/service/strategies/keyword.strategy";

/**
 * The strategy is constructed with an injected `loadRules` — which is exactly what that seam
 * exists for. These tests feed it in-memory rules and never touch the database.
 */

const rule = (over: Partial<KeywordRuleT> & Pick<KeywordRuleT, "slug" | "keywords">): KeywordRuleT => ({
    id: `id-${over.slug}`,
    response: `answer:${over.slug}`,
    suggestions: [],
    priority: 0,
    is_fallback: false,
    enabled: true,
    ...over,
});

const strategyOver = (rules: KeywordRuleT[]) =>
    new KeywordStrategy({ loadRules: async () => rules });

describe("KeywordStrategy", () => {
    const pricing = rule({
        slug: "pricing",
        keywords: ["price", "cost"],
        response: "Our pricing starts at $9.99/month.",
        suggestions: ["Is there a free trial?"],
    });
    const fallback = rule({
        slug: "fallback",
        keywords: [],
        priority: -1,
        is_fallback: true,
        response: "Sorry, I didn't catch that.",
        suggestions: ["help"],
    });

    test("🟢 a match answers with the rule's response, id and suggestions", async () => {
        const reply = await strategyOver([pricing, fallback]).resolve("what is the cost?");

        expect(reply).toEqual({
            response: pricing.response,
            matched_rule_id: pricing.id,
            suggestions: pricing.suggestions,
        });
    });

    test("🟢 no match falls back to the catalogue's fallback rule", async () => {
        const reply = await strategyOver([pricing, fallback]).resolve("blorptastic zzz");

        expect(reply?.response).toBe(fallback.response);
        expect(reply?.suggestions).toEqual(fallback.suggestions);
        // Null, not the fallback's id: nothing was actually *matched*, and the stored message
        // must not claim a rule produced this answer.
        expect(reply?.matched_rule_id).toBeNull();
    });

    test("🔴 no match and no fallback returns null rather than inventing an answer", async () => {
        // ConversationService turns this into a 500 and writes nothing, so a misconfigured
        // catalogue cannot leave half an exchange in someone's history.
        expect(await strategyOver([pricing]).resolve("blorptastic zzz")).toBeNull();
        expect(await strategyOver([]).resolve("anything")).toBeNull();
    });

    test("🔴 a disabled fallback is not used", async () => {
        const disabled = rule({ ...fallback, enabled: false });
        expect(await strategyOver([pricing, disabled]).resolve("blorptastic")).toBeNull();
    });

    test("🟢 identifies itself, which is what the container records and the logs report", () => {
        expect(strategyOver([]).name).toBe("keyword");
    });
});

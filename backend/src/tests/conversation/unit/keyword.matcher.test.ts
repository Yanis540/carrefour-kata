import { describe, expect, test } from "vitest";
import type { KeywordRuleT } from "@/model/keyword-rule.model";
import {
    containsKeyword,
    matchRule,
    normalize,
    tokenize,
} from "@/services/conversation/service/strategies/keyword.matcher";

/**
 * The chatbot's actual decision logic. Pure functions over a plain array — no database, no
 * clock — so every case below is a direct call with nothing mocked.
 */

/** Build a rule with the shape `getEnabledRules` returns, so the tests feed the real thing. */
const rule = (over: Partial<KeywordRuleT> & Pick<KeywordRuleT, "slug" | "keywords">): KeywordRuleT => ({
    id: over.slug,
    response: `answer:${over.slug}`,
    suggestions: [],
    priority: 0,
    is_fallback: false,
    enabled: true,
    ...over,
});

describe("normalize / tokenize", () => {
    test("🟢 lowercases, strips punctuation and collapses whitespace", () => {
        expect(normalize("  How MUCH does it cost?!  ")).toBe("how much does it cost");
        expect(tokenize("How MUCH?")).toEqual(["how", "much"]);
    });

    test("🟢 strips accents, so French input matches unaccented keywords", () => {
        expect(normalize("Combien ça coûte ?!")).toBe("combien ca coute");
        expect(normalize("créé à Noël")).toBe("cree a noel");
    });

    test("🟢 an empty or punctuation-only message yields no tokens", () => {
        expect(tokenize("")).toEqual([]);
        expect(tokenize("   ")).toEqual([]);
        expect(tokenize("?!...")).toEqual([]);
    });
});

describe("containsKeyword", () => {
    test("🔴 matches whole words only — a substring must not count", () => {
        // The bug a naive `content.includes(keyword)` ships.
        expect(containsKeyword(tokenize("that is surprising"), "pricing")).toBe(false);
        expect(containsKeyword(tokenize("a rapid reply"), "api")).toBe(false);
        expect(containsKeyword(tokenize("scanned the document"), "can")).toBe(false);
    });

    test("🟢 matches the same words when they stand alone", () => {
        expect(containsKeyword(tokenize("what is your pricing"), "pricing")).toBe(true);
        expect(containsKeyword(tokenize("do you have an API?"), "api")).toBe(true);
    });

    test("🟢 a multi-word keyword matches only as a consecutive phrase", () => {
        expect(containsKeyword(tokenize("how much is it"), "how much")).toBe(true);
        expect(containsKeyword(tokenize("how are you, much later"), "how much")).toBe(false);
    });
});

describe("matchRule", () => {
    const pricing = rule({ slug: "pricing", keywords: ["price", "cost", "how much"] });
    const plans = rule({ slug: "plans", keywords: ["plan", "plans", "subscription", "upgrade"] });
    const cancel = rule({ slug: "cancel", keywords: ["cancel", "unsubscribe"], priority: 10 });
    const delivery = rule({ slug: "delivery", keywords: ["delivery", "order", "tracking"] });
    const returns = rule({ slug: "returns", keywords: ["return", "damaged"], priority: 10 });
    const fallback = rule({ slug: "fallback", keywords: [], priority: -1, is_fallback: true });

    const catalogue = [pricing, plans, cancel, delivery, returns, fallback];

    test("🟢 finds the rule whose keyword appears in the message", () => {
        expect(matchRule("what does it cost?", catalogue)?.slug).toBe("pricing");
    });

    test("🟢 priority decides when two rules both match", () => {
        // "cancel my subscription" hits `cancel` (10) and `plans` (0) — the specific intent wins.
        expect(matchRule("I want to cancel my subscription", catalogue)?.slug).toBe("cancel");
        // "my order arrived damaged" hits `returns` (10) and `delivery` (0).
        expect(matchRule("my order arrived damaged", catalogue)?.slug).toBe("returns");
    });

    test("🟢 at equal priority, the rule matching more keywords wins", () => {
        const one = rule({ slug: "aaa-one", keywords: ["sync"] });
        const two = rule({ slug: "zzz-two", keywords: ["sync", "storage"] });
        // `aaa-one` would win the alphabetical tiebreak, so only the hit count can explain this.
        expect(matchRule("sync and storage", [one, two])?.slug).toBe("zzz-two");
    });

    test("🟢 resolution is deterministic when priority and hits are equal", () => {
        const first = rule({ slug: "aaa", keywords: ["sync"] });
        const second = rule({ slug: "bbb", keywords: ["sync"] });
        const answers = new Set(
            Array.from({ length: 20 }, () => matchRule("sync please", [first, second])?.slug)
        );
        expect(answers).toEqual(new Set(["aaa"]));
    });

    test("🔴 a disabled rule never matches", () => {
        const disabled = rule({ slug: "pricing", keywords: ["price"], enabled: false });
        expect(matchRule("what is the price?", [disabled])).toBeNull();
    });

    test("🔴 a fallback rule never wins a match — it is the strategy's job, not the matcher's", () => {
        const greedy = rule({
            slug: "fallback",
            keywords: ["price"],
            is_fallback: true,
            priority: 100,
        });
        expect(matchRule("what is the price?", [greedy])).toBeNull();
    });

    test("🔴 returns null when nothing matches or the message has no words", () => {
        expect(matchRule("blorptastic zzz", catalogue)).toBeNull();
        expect(matchRule("   ", catalogue)).toBeNull();
        expect(matchRule("anything", [])).toBeNull();
    });
});

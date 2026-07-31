import type { KeywordRuleT } from "@/model/keyword-rule.model";

/**
 * The matching itself — pure functions, no database, no clock, no randomness.
 *
 * Keeping this separate from the strategy is what makes the chatbot's actual behaviour
 * exhaustively unit-testable: every rule collision, accent and punctuation case is a plain
 * function call with no fixtures behind it.
 */

/**
 * Lowercase, strip accents, and reduce anything that is not a letter or digit to a space.
 * "Combien ça coûte ?!" and "combien ca coute" therefore normalise identically.
 */
export function normalize(content: string): string {
    return content
        .toLowerCase()
        .normalize("NFD")
        // Combining marks left behind by NFD — é becomes e + U+0301, drop the accent.
        .replace(/[̀-ͯ]/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

export function tokenize(content: string): string[] {
    const normalized = normalize(content);
    return normalized.length === 0 ? [] : normalized.split(" ");
}

/**
 * Does `keyword` occur in `tokens` as a whole word (or, for a multi-word keyword, as a
 * consecutive phrase)?
 *
 * Whole-word matching is the point: a substring check would fire the `pricing` rule on
 * "surprising" and the `api` rule on "rapid".
 */
export function containsKeyword(tokens: string[], keyword: string): boolean {
    const parts = tokenize(keyword);
    if (parts.length === 0) return false;

    if (parts.length === 1) return tokens.includes(parts[0]!);

    return tokens.some((_, index) => parts.every((part, offset) => tokens[index + offset] === part));
}

/** How many of a rule's keywords the message contains. */
export function countHits(tokens: string[], rule: KeywordRuleT): number {
    return rule.keywords.filter((keyword) => containsKeyword(tokens, keyword)).length;
}

/**
 * The best rule for a message, or `null` when nothing matched.
 *
 * Fallback rules never compete here — they are the strategy's answer when this returns null.
 *
 * Ties are broken deterministically, which matters because the catalogue overlaps by design:
 *   1. highest `priority`  — "cancel my subscription" answers about cancelling, not about plans
 *   2. most keyword hits   — a rule matching two words beats one matching a single word
 *   3. lowest `slug`       — a total order, so the same message always gets the same answer
 */
export function matchRule(content: string, rules: KeywordRuleT[]): KeywordRuleT | null {
    const tokens = tokenize(content);
    if (tokens.length === 0) return null;

    const candidates = rules
        .filter((rule) => rule.enabled && !rule.is_fallback)
        .map((rule) => ({ rule, hits: countHits(tokens, rule) }))
        .filter(({ hits }) => hits > 0);

    if (candidates.length === 0) return null;

    candidates.sort(
        (a, b) =>
            b.rule.priority - a.rule.priority ||
            b.hits - a.hits ||
            a.rule.slug.localeCompare(b.rule.slug)
    );

    return candidates[0]!.rule;
}

import { getEnabledRules, upsertKeywordRule } from "@/model/keyword-rule.model";
import { matchRule } from "@/services/conversation/service/strategies/keyword.matcher";
import { log } from "@/utils/Function";
import { globalLogger } from "@/utils/Logger";
import { KEYWORD_RULES } from "./keyword-rules";

/**
 * Bring the keyword catalogue in the database in line with the declared constant.
 *
 * Idempotent — the upsert matches on `slug`, so booting twice does not duplicate anything, and
 * editing a response in the constant updates the existing row. Called by `System.Start()`, so
 * Docker, `npm run dev` and the test bootstrap all go through the same path.
 */
export async function seedKeywordRules(): Promise<void> {
    for (const rule of KEYWORD_RULES) {
        await upsertKeywordRule({
            slug: rule.slug,
            keywords: [...rule.keywords],
            response: rule.response,
            suggestions: [...(rule.suggestions ?? [])],
            priority: rule.priority,
            is_fallback: rule.is_fallback ?? false,
            enabled: true,
        });
    }

    log(`🟢 Seeded ${KEYWORD_RULES.length} keyword rules`);
    await assertSuggestionsAreAnswerable();
}

/**
 * A quick reply is sent as an ordinary message, so its wording — not its intent — decides what
 * the bot answers. Two ways that goes wrong, both caught here by running the real matcher over
 * every seeded suggestion at boot:
 *
 *   - **dangling**: nothing matches, so the chip answers with the fallback. The bot offered a
 *     suggestion it cannot honour.
 *   - **self-loop**: the chip resolves back to the rule that offered it, so tapping it repeats
 *     the same answer and the conversation goes nowhere.
 *
 * Both are silent in production and obvious in a log line, which is why this runs on every boot
 * rather than living in a test somebody has to remember to write.
 */
async function assertSuggestionsAreAnswerable(): Promise<void> {
    const rules = await getEnabledRules();
    const dangling: string[] = [];
    const selfLoops: string[] = [];

    for (const rule of rules) {
        for (const suggestion of rule.suggestions) {
            const resolved = matchRule(suggestion, rules);
            if (!resolved) dangling.push(`${rule.slug} → "${suggestion}"`);
            else if (resolved.slug === rule.slug) selfLoops.push(`${rule.slug} → "${suggestion}"`);
        }
    }

    if (dangling.length > 0) {
        globalLogger.warn(
            `⚠️  ${dangling.length} quick reply(-ies) match no rule and would hit the fallback: ${dangling.join(", ")}`
        );
    }
    if (selfLoops.length > 0) {
        globalLogger.warn(
            `⚠️  ${selfLoops.length} quick reply(-ies) answer with the rule that offered them: ${selfLoops.join(", ")}`
        );
    }
}

export { KEYWORD_RULES } from "./keyword-rules";
export type { KeywordRuleSeedT } from "./keyword-rules";

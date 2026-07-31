import { getEnabledRules, type KeywordRuleT } from "@/model/keyword-rule.model";
import { matchRule } from "./keyword.matcher";

export type ReplyResolutionT = {
    response: string;
    /** The rule that produced the answer — null when the fallback answered. */
    matched_rule_id: string | null;
    /**
     * Follow-up prompts to offer as clickable chips. Tapping one sends it as an ordinary
     * message, so a keyword bot stops being a guessing game about what it understands.
     */
    suggestions: string[];
};

/**
 * How the bot decides what to say.
 *
 * `ConversationService` depends on this contract and nothing else, so the service never learns
 * that keyword rules exist — swapping in another way of answering is one line in the container.
 * It is the only abstraction in the backend that earns its keep, because the reply logic is the
 * part of this system genuinely likely to change.
 */
export interface IKeywordStrategy {
    /** Identifies the implementation in logs, so a swap is visible at runtime. */
    readonly name: string;
    /** The answer for a message, or null when nothing can be answered. */
    resolve(content: string): Promise<ReplyResolutionT | null>;
}

export type KeywordStrategyDeps = {
    /** Injected so the strategy is unit-testable against in-memory rules, with no database. */
    loadRules: () => Promise<KeywordRuleT[]>;
};

export class KeywordStrategy implements IKeywordStrategy {
    readonly name = "keyword";

    private deps: KeywordStrategyDeps;

    constructor(deps?: Partial<KeywordStrategyDeps>) {
        this.deps = { loadRules: deps?.loadRules ?? getEnabledRules };
    }

    async resolve(content: string): Promise<ReplyResolutionT | null> {
        const rules = await this.deps.loadRules();

        const matched = matchRule(content, rules);
        if (matched)
            return {
                response: matched.response,
                matched_rule_id: matched.id,
                suggestions: matched.suggestions,
            };

        // Nothing matched: answer with the catalogue's fallback rule. It is data, not a
        // constant, so the "I didn't understand" wording is editable without a deploy — and its
        // suggestions are what turn a dead end into a way forward.
        const fallback = rules.find((rule) => rule.is_fallback && rule.enabled);
        if (fallback)
            return {
                response: fallback.response,
                matched_rule_id: null,
                suggestions: fallback.suggestions,
            };

        // No fallback seeded — the service decides what to do rather than this strategy
        // inventing an answer.
        return null;
    }
}

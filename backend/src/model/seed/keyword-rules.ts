/**
 * The chatbot's answer catalogue — a declaration, not a script.
 *
 * `System.Start()` upserts this list on every boot (keyed on `slug`), so a fresh database is
 * never an empty chatbot and editing an answer here ships it with the code. The tests reseed
 * from this same constant, which means they assert the real shipped behaviour.
 *
 * `priority` disambiguates overlapping keywords: 10 marks a specific intent that must win over
 * a general catalogue answer. "cancel my subscription" hits both `cancel` (10) and `plans` (0),
 * and answers about cancelling.
 */
export type KeywordRuleSeedT = {
    /** Natural key for the idempotent upsert. */
    slug: string;
    /** Matched on whole words; a multi-word entry is matched as a phrase. */
    keywords: string[];
    response: string;
    priority: number;
    is_fallback?: boolean;
    /**
     * Follow-up prompts shown as clickable chips under the answer.
     *
     * Each one must contain a keyword of another rule, because tapping a chip sends it as an
     * ordinary message — there is no special endpoint, so a chip that matches nothing would
     * answer with the fallback. `seedKeywordRules` verifies this on every boot.
     */
    suggestions?: string[];
};

export const KEYWORD_RULES: readonly KeywordRuleSeedT[] = [
    {
        slug: "greeting",
        keywords: ["hello", "hi", "hey", "good morning", "good evening"],
        priority: 0,
        response: "Hello! How can I assist you today?",
        suggestions: [
            "How much does it cost?",
            "What features do you offer?",
            "help",
        ],
    },
    {
        slug: "pricing",
        keywords: ["price", "cost", "pricing", "how much"],
        priority: 0,
        response: "Our pricing starts at $9.99/month.",
        suggestions: [
            "What plans are available?",
            "Is there a free trial?",
            "How does billing work?",
        ],
    },
    {
        slug: "help",
        keywords: ["help", "support", "assist"],
        priority: 0,
        response: "I'm here to help. What can I do for you?",
        suggestions: [
            "How much does it cost?",
            "What features do you offer?",
            "Track my order",
            "I want a refund",
            "Talk to a human",
        ],
    },
    {
        slug: "features",
        keywords: ["features", "services", "capabilities"],
        priority: 0,
        response: "We offer cloud storage, real-time sync and 24/7 support.",
        suggestions: [
            "What are the storage limits?",
            "Do you have a mobile app?",
            "Do you have an API?",
        ],
    },
    {
        slug: "plans",
        keywords: ["plan", "plans", "subscription", "upgrade"],
        priority: 0,
        response: "Three plans: Starter at $9.99, Pro at $24.99, and Enterprise on quote.",
        suggestions: [
            "Is there a free trial?",
            "How does billing work?",
            "What are the storage limits?",
        ],
    },
    {
        slug: "trial",
        keywords: ["trial", "free", "demo"],
        priority: 0,
        response: "Every feature is free for 14 days — no card required.",
        suggestions: [
            "What plans are available?",
            "How much does it cost?",
        ],
    },
    {
        slug: "billing",
        keywords: ["billing", "invoice", "receipt", "payment"],
        priority: 0,
        response: "Invoices live under Billing → History, and we can email them to you monthly.",
        suggestions: [
            "I want a refund",
            "How do I cancel?",
        ],
    },
    {
        slug: "refund",
        keywords: ["refund", "money back", "reimbursement"],
        priority: 10,
        response: "Refunds are granted within 30 days of purchase — send us your order id.",
        suggestions: [
            "Talk to a human",
            "How do I return an item?",
        ],
    },
    {
        slug: "cancel",
        keywords: ["cancel", "unsubscribe", "terminate"],
        priority: 10,
        response:
            "You can cancel anytime in Settings → Subscription; access lasts until the end of the period.",
        suggestions: [
            "What plans are available?",
            "Talk to a human",
        ],
    },
    {
        slug: "account",
        keywords: ["account", "profile", "settings"],
        priority: 0,
        response: "Account settings are under your avatar → Settings.",
        suggestions: [
            "I forgot my password",
            "Is my data secure?",
        ],
    },
    {
        slug: "password",
        keywords: ["password", "forgot", "reset", "sign in"],
        priority: 10,
        response: "Use 'Forgot password' on the sign-in page — the link stays valid 30 minutes.",
        suggestions: [
            "Talk to a human",
            "Where are my account settings?",
        ],
    },
    {
        slug: "security",
        keywords: ["security", "privacy", "gdpr", "data"],
        priority: 0,
        response: "Data is encrypted in transit and at rest, and we are GDPR compliant.",
        suggestions: [
            "Where are my account settings?",
            "Talk to a human",
        ],
    },
    {
        slug: "contact",
        keywords: ["contact", "human", "agent", "phone"],
        priority: 10,
        response: "A human is reachable at support@example.test or +33 1 23 45 67 89.",
        suggestions: [
            "What are your opening hours?",
            "Is anything down right now?",
        ],
    },
    {
        slug: "hours",
        keywords: ["hours", "open", "availability", "schedule"],
        priority: 0,
        response: "Support answers 24/7, and live chat replies in about 4 minutes.",
        suggestions: [
            "Talk to a human",
            "help",
        ],
    },
    {
        slug: "delivery",
        keywords: ["delivery", "shipping", "tracking", "order"],
        priority: 0,
        response: "Orders ship within 24h and you receive a tracking link by email.",
        suggestions: [
            "How do I return an item?",
            "I want a refund",
            "Talk to a human",
        ],
    },
    {
        slug: "returns",
        keywords: ["return", "exchange", "damaged"],
        priority: 10,
        response: "Returns are free within 14 days — start one from Orders → Return.",
        suggestions: [
            "I want a refund",
            "Talk to a human",
        ],
    },
    {
        slug: "integrations",
        keywords: ["integration", "api", "webhook", "sdk"],
        priority: 0,
        response: "We expose a REST API and webhooks — the reference is at /docs.",
        suggestions: [
            "Do you have a mobile app?",
            "Is my data secure?",
        ],
    },
    {
        slug: "mobile",
        keywords: ["mobile", "ios", "android", "app"],
        priority: 0,
        response: "Our apps are on the App Store and Google Play.",
        suggestions: [
            "What features do you offer?",
            "How much does it cost?",
        ],
    },
    {
        slug: "storage",
        keywords: ["storage", "quota", "limit", "space"],
        priority: 0,
        response: "Starter includes 50 GB, Pro 1 TB, and Enterprise is unlimited.",
        suggestions: [
            "What plans are available?",
            "How much does it cost?",
        ],
    },
    {
        slug: "status",
        keywords: ["status", "down", "outage", "bug"],
        priority: 10,
        response:
            "Live status is on our status page — tell me what you were doing when it broke and I'll pass it on.",
        suggestions: [
            "Talk to a human",
            "What are your opening hours?",
        ],
    },
    {
        slug: "thanks",
        keywords: ["thanks", "thank you", "thx"],
        priority: 0,
        response: "Happy to help!",
        suggestions: [
            "help",
        ],
    },
    {
        slug: "goodbye",
        keywords: ["bye", "goodbye", "see you"],
        priority: 0,
        response: "Talk to you soon!",
        suggestions: [
            "help",
        ],
    },
    {
        slug: "fallback",
        keywords: [],
        priority: -1,
        is_fallback: true,
        response:
            "Sorry, I didn't catch that. Try asking about pricing, features or delivery — or type 'help'.",
        suggestions: [
            "How much does it cost?",
            "What features do you offer?",
            "Track my order",
            "help",
        ],
    },
] as const satisfies readonly KeywordRuleSeedT[];

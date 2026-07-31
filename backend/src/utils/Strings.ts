/**
 * Fill a `{placeholder}` message template from a log dictionary.
 *
 * The same filled string is used twice — as the logger line and as the envelope `message` —
 * so a log entry and what the client received always read identically.
 */
export function formatString(template: string, values: Record<string, unknown>): string {
    return template.replace(/{(\w+)}/g, (match, key: string) =>
        key in values ? String(values[key]) : match
    );
}

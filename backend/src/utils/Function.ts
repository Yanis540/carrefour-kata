/**
 * Boot-time console output. Silent under vitest so a test run stays readable — anything that
 * matters at runtime goes through a `Logger` instead (see `utils/Logger.ts`).
 */
export function log(message: string, ...optionalParams: unknown[]): void {
    if (process.env.NODE_ENV === "test") return;
    console.log(message, ...optionalParams);
}

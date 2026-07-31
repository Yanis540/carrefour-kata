import { formatString } from "@/utils/Strings";

/**
 * Terminate with a code from the `ExitCodes` dictionary, so the reason a process died is a
 * named entry rather than a bare number in a container log.
 */
export function exitProcess(code: ICode<IExitCodes>, values: Record<string, unknown> = {}): never {
    console.error(`📛 ${formatString(code.message, values)}`);
    process.exit(code.code);
}

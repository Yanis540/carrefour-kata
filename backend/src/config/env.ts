import { existsSync } from "node:fs";
import path from "node:path";
import { log } from "@/utils/Function";

/**
 * Environment loading and validation — the first module the app evaluates.
 *
 * Node reads dotenv files natively (`process.loadEnvFile`), so there is no `dotenv`
 * dependency. The file is optional: under Docker the variables come from compose, and under
 * vitest they come from `.test.env`, which the vitest config loads before anything else.
 */
const envFile = path.resolve(process.cwd(), ".env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

/** A variable the app cannot start without. Missing → explicit exit, never a cryptic failure later. */
function GetNecessaryEnv(field: string): string {
    const value = process.env[field];
    if (!value) {
        console.error(`🔴 Missing required env variable '${field}' — copy .env.example to .env`);
        process.exit(1);
    }
    const isSecret = /KEY|SECRET|PASSWORD|URL/.test(field);
    log(`🟢 env '${field}': ${isSecret ? "*".repeat(12) : value}`);
    return value;
}

/** A variable with a sane default. Logs which value won, so a surprising port is visible at boot. */
function CheckEnv(field: string, fallback: string): string {
    const value = process.env[field];
    if (value) {
        log(`🟢 env '${field}': ${value}`);
        return value;
    }
    log(`🟡 env '${field}': undefined → falling back to '${fallback}'`);
    return fallback;
}

log("---------------------------- ENV ----------------------------");

export const NODE_ENV = CheckEnv("NODE_ENV", "DEV");
export const InDev = NODE_ENV === "DEV";
export const InTest = NODE_ENV === "test";

export const PORT = Number(CheckEnv("BACK_PORT", "4000"));

/**
 * Allowed CORS origins, comma-separated.
 *
 * A list rather than a single value because one deployed API legitimately serves more than one
 * front end: the hosted app and a developer running `npm run dev` against it. With a single
 * origin, adding the second means breaking the first.
 */
export const FRONT_URL = CheckEnv("FRONT_URL", "http://localhost:3000");
export const FRONT_URLS = FRONT_URL.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
/** Maximum accepted JSON body, in bytes. Default 5 MiB. */
export const sizeLimit = Number(CheckEnv("BACK_SIZE_LIMIT", "5242880"));

export const DATABASE_URL = GetNecessaryEnv("DATABASE_URL");

log("-------------------------------------------------------------");

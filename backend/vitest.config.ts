import path from "node:path";
import { defineConfig } from "vitest/config";

// Forced before anything else evaluates: `config/env.ts` reads process.env at import time, and
// `process.loadEnvFile` never overrides an already-set variable — so whatever is set here wins
// over a developer's `.env`.
process.env.NODE_ENV = "test";

// The suite is pure: nothing opens a connection. But importing a service pulls in the Prisma
// client, and `config/env.ts` exits the process when DATABASE_URL is missing. A dummy URL keeps
// the import graph happy — PrismaClient does not connect until its first query, which never
// happens here. That is what lets `npm test` run with no database at all.
process.env.DATABASE_URL ??= "postgresql://unit:unit@127.0.0.1:5432/unit?schema=test";

export default defineConfig({
    resolve: {
        alias: { "@": path.resolve(process.cwd(), "src") },
    },
    test: {
        environment: "node",
        include: ["src/tests/**/unit/**/*.test.ts"],
    },
});

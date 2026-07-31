import { PrismaClient } from "@prisma/client";
import { InDev } from "@/config/env";

/**
 * The one Prisma client for the process.
 *
 * It is cached on `globalThis` in development because `tsx watch` re-evaluates modules on every
 * save — without the cache each reload would open a new connection pool until Postgres starts
 * refusing connections.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
    globalForPrisma.prisma ??
    new PrismaClient({
        errorFormat: "minimal",
    });

if (InDev) globalForPrisma.prisma = db;

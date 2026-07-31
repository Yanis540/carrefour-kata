import { db } from "@/model/db";
import { seedKeywordRules } from "@/model/seed";
import { initServices } from "@/container";
import { log } from "@/utils/Function";

/**
 * The application lifecycle, in one place.
 *
 * `Start()` is awaited BEFORE the server listens (production) and before any test runs
 * (`beforeAll`), so both go through the identical boot path — a service that only works because
 * of some listen-time side effect cannot exist.
 */
export default class System {
    static async Start(): Promise<void> {
        await db.$connect();
        log("🟢 Connected to the database");

        // The keyword catalogue is reference data, not user data: upserting it on every boot
        // means a fresh database is never an empty chatbot, and an edited answer ships with the
        // code instead of waiting for someone to remember a seed command.
        await seedKeywordRules();

        await initServices();
    }

    static async Stop(): Promise<void> {
        await db.$disconnect();
        log("🟢 Disconnected from the database");
    }
}

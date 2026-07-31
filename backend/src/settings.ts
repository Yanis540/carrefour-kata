import { db } from "@/libs/db";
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

        await initServices();
    }

    static async Stop(): Promise<void> {
        await db.$disconnect();
        log("🟢 Disconnected from the database");
    }
}

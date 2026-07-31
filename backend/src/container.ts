import { log } from "@/utils/Function";
import { HealthService, type IHealthService } from "@/services/health";

/**
 * Composition root.
 *
 * Every service is constructed exactly once, here, through {@link register} — which also
 * records its declared dependency edges. Services reach each other through the `services`
 * registry at call time rather than through constructor injection, so two features can
 * collaborate without their modules importing each other and forming a cycle.
 *
 * External boundaries (the reply strategy, later) are swappable: the test bootstrap calls
 * {@link configureContainer} with a fake BEFORE {@link initServices}, so no test depends on the
 * production implementation.
 */

export type ServiceRegistration = { name: string; deps: string[] };

const registrations: ServiceRegistration[] = [];

/** Record a service instance and the registered names it reaches through `services.*`. */
export function register<T>(name: string, instance: T, deps: string[] = []): T {
    registrations.push({ name, deps });
    return instance;
}

/** Every registration, in wiring order. */
export const getRegistrations = (): ServiceRegistration[] => [...registrations];

/**
 * The wired service instances, typed by their INTERFACES — controllers and tests never hold a
 * concrete class. Populated by {@link initServices} before `listen` in production and in
 * `beforeAll` in tests, so any handler reading `services.x` finds it constructed.
 */
export type Services = {
    healthService: IHealthService;
};

export const services = {} as Services;

/**
 * Boot the container: construct every service in dependency order and await its `init()` hook.
 * Called by `System.Start()`. Throws on failure — the caller decides between a process exit
 * (production) and a failed test run.
 */
export const initServices = async (): Promise<void> => {
    // Re-entrant: tests boot the container once per file, so rebuild the registry from scratch.
    registrations.length = 0;

    services.healthService = register("HealthService", new HealthService());

    log("🟢 All services initialized");
};

import { log } from "@/utils/Function";
import { AuthService, type IAuthService } from "@/services/auth";
import {
    ConversationService,
    KeywordStrategy,
    type IConversationService,
    type IKeywordStrategy,
} from "@/services/conversation";
import { HealthService, type IHealthService } from "@/services/health";

/**
 * Composition root.
 *
 * Every service is constructed exactly once, here, through {@link register} — which also records
 * its declared dependency edges. Services reach each other through the `services` registry at
 * call time rather than through constructor injection, so two features can collaborate without
 * their modules importing each other and forming a cycle.
 *
 * The reply strategy is the one genuinely swappable boundary: {@link configureContainer} lets
 * the test bootstrap inject a fake before {@link initServices} runs, and shipping an LLM-backed
 * bot would be a single line below.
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

export type ContainerOverrides = {
    strategy?: IKeywordStrategy;
};

let overrides: ContainerOverrides = {};

/**
 * Inject fakes — MUST be called before {@link initServices}. The test bootstrap is the only
 * caller; production never touches it and keeps the real implementations.
 */
export const configureContainer = (next: ContainerOverrides): void => {
    overrides = next;
};

/**
 * The wired service instances, typed by their INTERFACES — controllers and tests never hold a
 * concrete class.
 */
export type Services = {
    healthService: IHealthService;
    authService: IAuthService;
    conversationService: IConversationService;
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
    services.authService = register("AuthService", new AuthService());

    const strategy = overrides.strategy ?? new KeywordStrategy();
    services.conversationService = register(
        "ConversationService",
        new ConversationService({ strategy }),
        [`strategy:${strategy.name}`]
    );

    log(`🟢 All services initialized (reply strategy: ${strategy.name})`);
};

import path from "node:path";
import winston, { type Logform } from "winston";

/**
 * Structured logging, one instance per domain (`new Logger('chat')`).
 *
 * Each instance writes JSON lines to `logs/<domain>.log` — machine-readable, one file per
 * feature — and a formatted line to the console. Services never call `console.log`; they log
 * through their own instance so every line carries the domain and the envelope `type`.
 */

const LogsRoot = path.resolve(process.cwd(), "logs");

const printf = (model: string) => (info: Logform.TransformableInfo) => {
    const logType = info.type ? ` | ${String(info.type)}` : "";
    return `${String(info.timestamp)} [${info.level?.toUpperCase()}${logType}] ${model.toUpperCase()} : ${String(info.message)}`;
};

export default class Logger {
    private logger: winston.Logger;

    constructor(model: string) {
        this.logger = winston.createLogger({
            defaultMeta: { service: model },
            transports: [
                new winston.transports.File({
                    level: "silly",
                    filename: path.join(LogsRoot, `${model}.log`),
                    format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
                }),
                new winston.transports.Console({
                    level: "silly",
                    format: winston.format.combine(
                        winston.format.timestamp(),
                        winston.format.printf(printf(model))
                    ),
                    // A test run asserts on responses, not on stderr noise.
                    silent: process.env.NODE_ENV === "test",
                }),
            ],
        });
    }

    error(message: string, meta?: object): void {
        this.logger.error(message, meta);
    }

    warn(message: string, meta?: object): void {
        this.logger.warn(message, meta);
    }

    info(message: string, meta?: object): void {
        this.logger.info(message, meta);
    }

    debug(message: string, meta?: object): void {
        this.logger.debug(message, meta);
    }
}

/** Catch-all instance for cross-cutting concerns (the error middleware, boot failures). */
export const globalLogger = new Logger("global");

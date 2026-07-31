import { HttpCodes } from "@/config/Errors";
import type { IService } from "@/services/service.types";
import { ErrorResponseC, SuccessResponseC } from "@/types/services.response";
import { formatString } from "@/utils/Strings";
import { db } from "@/model/db";
import healthLogs, { healthLogger, type IHealthLogs } from "./health.logs";

export type HealthStatusT = {
    status: "ok";
    /** Seconds since the process started. */
    uptime: number;
    /** Whether the database answered a trivial query. */
    database: "up" | "down";
};

/** Liveness probe. The Docker HEALTHCHECK and the compose dependency both wait on it. */
export interface IHealthService extends IService {
    executeGetHealth(): Promise<ResponseT<HealthStatusT>>;
}

export class HealthService implements IHealthService {
    async executeGetHealth(): Promise<ResponseT<HealthStatusT>> {
        const uptime = Math.round(process.uptime());
        try {
            // A liveness probe that never touches the database would report "up" while every
            // real endpoint fails, so the check costs one trivial round-trip.
            await db.$queryRaw`SELECT 1`;

            const resp: ICode<IHealthLogs> = healthLogs.HEALTH_CHECK_SUCCESS;
            const message = formatString(resp.message, { uptime });
            // debug, not info: the container probes this every 10 seconds.
            healthLogger.debug(message, { type: resp.type });

            return new SuccessResponseC(
                HttpCodes.OK.code,
                resp.type,
                { status: "ok", uptime, database: "up" },
                message
            );
        } catch (error) {
            const resp: ICode<IHealthLogs> = healthLogs.HEALTH_CHECK_ERROR;
            const message = formatString(resp.message, { error: (error as Error).message });
            healthLogger.error(message, { type: resp.type });

            return new ErrorResponseC(
                HttpCodes.InternalServerError.code,
                resp.type,
                message,
                error
            );
        }
    }
}

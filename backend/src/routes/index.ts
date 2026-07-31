import type { Application } from "express";
import { HttpCodes } from "@/config/Errors";
import { SuccessResponse } from "@/utils/Response";
import { healthRouter } from "@/services/health/health.route";

/** Every router the API exposes, mounted in one place. */
export default function SetRouters(app: Application): void {
    app.get("/", (_req, res) =>
        SuccessResponse(
            res,
            HttpCodes.OK.code,
            "API_ROOT",
            { name: "carrefour-support-chatbot", docs: "/docs" },
            "Carrefour support chatbot API"
        )
    );

    app.use("/health", healthRouter);
}

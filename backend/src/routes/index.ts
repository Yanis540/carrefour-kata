import type { Application } from "express";
import swaggerUi from "swagger-ui-express";
import { HttpCodes } from "@/config/Errors";
import { SuccessResponse } from "@/utils/Response";
import { openapiDocument } from "@/docs/openapi";
import { healthRouter } from "@/services/health/health.route";
import { authRouter } from "@/services/auth/auth.route";
import { conversationsRouter } from "@/services/conversation/conversation.route";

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

    // The raw document, for tooling that generates clients or diffs the contract in CI.
    app.get("/docs.json", (_req, res) => {
        res.status(HttpCodes.OK.code).json(openapiDocument);
    });
    app.use(
        "/docs",
        swaggerUi.serve,
        swaggerUi.setup(openapiDocument, {
            customSiteTitle: "Support Chatbot API",
            // Keeps the Authorize credentials across reloads while trying endpoints out.
            swaggerOptions: { persistAuthorization: true, displayRequestDuration: true },
        })
    );

    app.use("/health", healthRouter);
    app.use("/api/auth", authRouter);
    app.use("/api/conversations", conversationsRouter);
}

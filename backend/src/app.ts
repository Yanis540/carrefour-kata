import http from "node:http";
import express from "express";
import cors from "cors";
import { InTest, PORT, sizeLimit } from "@/config/env";
import { ExitCodes, HttpCodes } from "@/config/Errors";
import System from "@/settings";
import SetRouters from "@/routes/index";
import { errorMiddleware } from "@/middlewares/error.middleware";
import { ErrorResponse } from "@/utils/Response";
import { exitProcess } from "@/utils/Process";
import { log } from "@/utils/Function";

export const app = express();
app.set("trust proxy", 1);

export const server = http.createServer(app);

// Open CORS, stated explicitly rather than relying on the library default. This API is a
// public demo with no cookie and no session: authentication is an `Authorization: Basic`
// header the client sets explicitly, and a browser never attaches it on its own, so there is
// no cross-site request an origin allowlist would prevent — it would only mean redeploying
// the API every time a frontend moves. An API holding a session cookie needs the opposite.
// NOTE : this is only for the demo, in production  we would restrict the origin to your frontend domain.
app.use(cors({ origin: "*" }));
app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: sizeLimit }));

SetRouters(app);

// Unknown route → the same error envelope as everything else. Express 5 no longer accepts
// `app.use('*', …)`; a handler with no path is the replacement.
app.use((req, res) =>
    ErrorResponse(
        res,
        HttpCodes.NotFound.code,
        HttpCodes.NotFound.type,
        `Route ${req.method} ${req.originalUrl} does not exist`
    )
);

app.use(errorMiddleware);

// Guarded so supertest can import `app` without binding a port.
if (!InTest) {
    System.Start()
        .then(() => {
            server.listen(PORT, () => {
                const port_msg = `Server running on port: ${PORT}.`;
                const url_msg = `The backend is open in:  http://localhost:${PORT} .`;
                const max_length = Math.max(url_msg.length, port_msg.length) + 4;
                const n = Math.floor((max_length - port_msg.length) / 2);
                const m = Math.floor((max_length - url_msg.length) / 2);

                log(" " + "-".repeat(max_length));
                log(`|${" ".repeat(n)}${port_msg}${" ".repeat(n)}|`);
                log(`|${" ".repeat(m)}${url_msg}${" ".repeat(m)}|`);
                log(" " + "-".repeat(max_length));
                log("🟢 Server is ready to accept requests");
            });
        })
        .catch((error: unknown) => {
            console.error("📛 Failed to start the system:", error);
            exitProcess(ExitCodes.ERROR_GENERIC, { error });
        });
}

export default app;

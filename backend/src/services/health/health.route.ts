import { Router } from "express";
import { getHealth } from "./health.controller";
import { getHealthLimiter } from "./service/health.ratelimitor";

// Middleware order is always: limiter → (auth) → validator(s) → controller.
const router = Router();

router.get("/", getHealthLimiter, getHealth);

export const healthRouter = router;

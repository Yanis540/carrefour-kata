import { Router } from "express";
import { authUser } from "@/middlewares/auth.middleware";
import { getMe, login, signUp } from "./auth.controller";
import { loginLimiter, meLimiter, signUpLimiter } from "./service/auth.ratelimitor";
import { validatorLogin, validatorSignUp } from "./service/auth.validator";

// Order is always: limiter → auth → validator(s) → controller.
const router = Router();

router.post("/signup", signUpLimiter, validatorSignUp, signUp);
router.post("/login", loginLimiter, validatorLogin, login);
router.get("/me", meLimiter, authUser, getMe);

export const authRouter = router;

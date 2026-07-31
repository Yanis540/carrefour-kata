import type { Request, Response } from "express";
import { services } from "@/container";
import { respond } from "@/utils/Response";
import { credentialsSchema } from "./service/auth.validator";

// POST /api/auth/signup
export const signUp = async (req: Request, res: Response) => {
    const data = credentialsSchema.parse(req.body);
    return respond(res, await services.authService.executeSignUp(data));
};

// POST /api/auth/login
export const login = async (req: Request, res: Response) => {
    const data = credentialsSchema.parse(req.body);
    return respond(res, await services.authService.executeLogin(data));
};

// GET /api/auth/me — the credentials were already verified by `authUser`.
export const getMe = async (req: Request, res: Response) => {
    return respond(res, await services.authService.executeGetMe(req.user!));
};

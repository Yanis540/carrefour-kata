import axios, { type AxiosRequestConfig } from "axios";
import { SERVER_URL } from "@/config/env";
import { encodeBasicToken, useAuth } from "@/features/auth/stores/use-auth.store";

type ApiInit = Omit<AxiosRequestConfig, "url" | "data" | "baseURL"> & {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: unknown;
    /** Skip the credential header — used by sign-up and sign-in, which have no session yet. */
    anonymous?: boolean;
};

/**
 * The single place axios is called.
 *
 * It injects the Basic credential, so no component or hook ever handles it, and returns the
 * parsed response envelope. Errors propagate as `AxiosError` so `util/error.handler` can turn
 * the backend's `message` into a toast.
 */
export async function api<T = unknown>(path: string, init: ApiInit = {}): Promise<T> {
    const { method = "GET", body, headers, anonymous, ...rest } = init;
    // Read at call time, not at module load: the store may be rehydrated after this module is
    // evaluated, and the credentials change on sign-in/out.
    const credentials = useAuth.getState().credentials;

    const response = await axios.request<T>({
        url: `${SERVER_URL}${path}`,
        method,
        data: body,
        headers: {
            ...(!anonymous && credentials
                ? { Authorization: `Basic ${encodeBasicToken(credentials)}` }
                : {}),
            ...((headers as Record<string, string> | undefined) ?? {}),
        },
        ...rest,
    });

    return response.data;
}

/**
 * `NEXT_PUBLIC_*` values are inlined at build time, which is why the frontend is not part of
 * docker compose — changing this URL in a container would mean rebuilding the image.
 */
export const SERVER_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

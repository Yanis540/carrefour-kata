// The route is deliberately NOT re-exported: the container imports this barrel, and a route
// export would drag the controller — which imports the container back — into a cycle that is
// evaluated at module load. `routes/index.ts` imports `./health.route` directly instead.
export * from "./service/health.service";
export * from "./service/health.logs";

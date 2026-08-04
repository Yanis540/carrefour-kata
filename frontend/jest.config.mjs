import nextJest from "next/jest.js";

// `next/jest` wires the SWC transform (TypeScript + JSX, no Babel config) and the `@/` alias
// from tsconfig, so the tests compile exactly like the app does.
const createJestConfig = nextJest({ dir: "./" });

/** @type {import('jest').Config} */
const config = {
    // Node by default: the logic tests (message ordering, error mapping) have no DOM. The
    // component tests opt into jsdom per file with a `@jest-environment jsdom` docblock, so
    // the pure tests stay free of a browser environment they don't need.
    testEnvironment: "node",
    setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
    testPathIgnorePatterns: ["<rootDir>/.next/", "<rootDir>/node_modules/"],
};

export default createJestConfig(config);

/**
 * @file orval.config.ts
 * @description Orval configuration to generate typed React Query hooks and Zod schemas
 * from the live NestJS CMMS backend OpenAPI specification.
 *
 * TODO: Run `pnpm gen:api` once the backend is up.
 */
import { defineConfig } from "orval";

export default defineConfig({
  maintainflowApi: {
    input: {
      // To regenerate: run pnpm gen:api (live) or patch the spec first if the live URL is unreachable.
      // Patched local spec at docs/audit/api/swagger-patched.json fixes 3 spec validation bugs.
      target: "https://eliteserver.tail46b86c.ts.net:8443/api/docs-json",
    },
    output: {
      mode: "tags-split",
      target: "src/lib/api/generated/",
      schemas: "src/lib/api/generated/model",
      client: "react-query",
      mock: false,
      override: {
        mutator: {
          path: "./src/lib/api/client.ts",
          name: "customInstance",
        },
      },
    },
  },
  maintainflowZod: {
    input: {
      target: "https://eliteserver.tail46b86c.ts.net:8443/api/docs-json",
    },
    output: {
      mode: "tags-split",
      target: "src/lib/api/generated/zod/",
      client: "zod",
    },
  },
});

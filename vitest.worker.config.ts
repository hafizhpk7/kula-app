import { defineConfig } from "vitest/config";

// Tes Worker push (PN2): murni, tanpa jaringan dan tanpa D1 sungguhan. `npm run test:worker`
export default defineConfig({ test: { environment: "node", include: ["worker/test/**/*.test.ts"] } });

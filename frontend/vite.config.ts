import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

const base = process.env.PIATARO_BASE ?? "/";

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  test: { environment: "node", include: ["src/**/*.test.ts"] },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "@core": path.resolve(import.meta.dirname, "./src/core"),
      "@app": path.resolve(import.meta.dirname, "./src/app"),
    },
  },
});

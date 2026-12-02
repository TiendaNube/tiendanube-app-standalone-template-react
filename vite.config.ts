import { defineConfig } from "vite";
import { nodePolyfills } from "vite-plugin-node-polyfills";
import path from "path";
import svgr from "vite-plugin-svgr";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  optimizeDeps: {
    include: [
      "@nimbus-ds/patterns",
      "@nimbus-ds/components",
      "@nimbus-ds/styles",
    ],
  },
  plugins: [
    svgr(),
    react(),
    nodePolyfills({
      globals: {
        Buffer: command === "build" ? "build" : "dev",
        global: command === "build" ? "build" : "dev",
        process: command === "build" ? "build" : "dev",
      },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
}));

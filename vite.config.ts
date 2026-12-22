import { defineConfig } from "vite";
import path from "path";
import svgr from "vite-plugin-svgr";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  define: {
    global: "globalThis",
    "process.env.APP_NAME": JSON.stringify(process.env.APP_NAME ?? ""),
  },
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
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});

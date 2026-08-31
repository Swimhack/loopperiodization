import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { strixTagger } from "./build/strix-tagger.ts";

export default defineConfig(({ command }) => {
  const development = command === "serve";
  return {
    server: {
      host: "127.0.0.1",
      port: 8080,
      strictPort: true,
      // In production nginx maps /admin-api/ onto the API's /api/ prefix. The
      // dev server does the same so /edit works against a locally running API
      // without a different base URL.
      proxy: {
        "/admin-api": {
          target: process.env.VITE_DEV_API_TARGET || "http://127.0.0.1:3106",
          changeOrigin: false,
          rewrite: (requestPath) => requestPath.replace(/^\/admin-api/, "/api"),
        },
      },
    },
    // Source annotations are useful to the editor in development, but never
    // increase or expose metadata in the public production bundle.
    plugins: [
      development && strixTagger({ root: import.meta.dirname }),
      react(),
    ].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
    test: {
      exclude: ["server/**", "node_modules/**", "dist/**"],
    },
  };
});

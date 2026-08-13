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

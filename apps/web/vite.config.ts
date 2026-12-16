import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: "es2022",
    sourcemap: false,
    // The Stellar SDK is one ~130 kB gzip chunk; it is cached separately from app code.
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        // Separate long-lived vendor chunks so they load in parallel and stay cached.
        codeSplitting: {
          groups: [
            {
              name: "stellar",
              test: /node_modules[\\/](@stellar[\\/]stellar-(sdk|base)|@stellar[\\/]js-xdr|buffer|bignumber\.js)/,
            },
            { name: "react", test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
            { name: "motion", test: /node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
});

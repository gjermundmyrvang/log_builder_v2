import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// base './' makes the build work on any GitHub Pages path.
export default defineConfig({
  base: "/log_builder_v2/",
  plugins: [react(), tailwindcss()],
  test: { environment: "node" },
});

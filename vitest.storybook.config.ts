import { playwright } from "@vitest/browser-playwright";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { defineConfig, mergeConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import viteConfig from "./vite.config";

const dirname = path.dirname(fileURLToPath(import.meta.url));

// Every dependency the preview and stories pull in has to be pre-bundled. If Vite
// discovers one mid-run it reloads the page and aborts the test file that is
// currently executing, which shows up in CI as "Vitest failed to find the
// runner" / "Vite unexpectedly reloaded a test".
const optimizedDeps = [
  "react",
  "react-dom",
  "react/jsx-dev-runtime",
  "react-router-dom",
  "@tanstack/react-query",
  "zod",
  "zod/locales",
  "i18next",
  "react-i18next",
  "@stellar/freighter-api",
];

export default mergeConfig(
  { ...viteConfig, test: undefined },
  defineConfig({
    optimizeDeps: {
      include: optimizedDeps,
    },
    plugins: [
      storybookTest({
        configDir: path.join(dirname, ".storybook"),
      }),
    ],
    test: {
      name: "storybook",
      browser: {
        enabled: true,
        provider: playwright({}),
        headless: true,
        instances: [{ browser: "chromium" }],
      },
      deps: {
        optimizer: {
          web: {
            include: optimizedDeps,
          },
        },
      },
    },
  }),
);

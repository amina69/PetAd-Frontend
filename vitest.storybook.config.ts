import { playwright } from "@vitest/browser-playwright";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { defineConfig, mergeConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import viteConfig from "./vite.config";

const dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Storybook's index imports the app shell, so these dependencies must be
 * pre-bundled before the first story runs. Without them Vite re-optimizes and
 * reloads in the middle of the suite, which makes hook-based stories fail on a
 * cold cache.
 */
const optimizedDeps = [
  "react",
  "react-dom",
  "react/jsx-dev-runtime",
  "zod",
  "zod/locales",
  "react-router-dom",
  "@tanstack/react-query",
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

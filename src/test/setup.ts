import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "../mocks/server";

// Node 22+ exposes an experimental global `localStorage` that is undefined
// unless started with `--localstorage-file`. Keep browser-oriented tests
// deterministic when that global shadows jsdom's storage implementation.
if (typeof window !== "undefined") {
  let storage: Storage | undefined;
  try {
    storage = window.localStorage;
  } catch {
    storage = undefined;
  }

  if (!storage) {
    const values = new Map<string, string>();
    storage = {
      get length() {
        return values.size;
      },
      clear: () => values.clear(),
      getItem: (key) => values.get(key) ?? null,
      key: (index) => Array.from(values.keys())[index] ?? null,
      removeItem: (key) => values.delete(key),
      setItem: (key, value) => values.set(key, String(value)),
    };
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: storage,
    });
  }

  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: storage,
  });
}

// ─── MSW ──────────────────────────────────────────────────────────────
beforeAll(() => server.listen({ onUnhandledRequest: "warn" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// ─── DOM cleanup ─────────────────────────────────────────────────────
afterEach(() => {
  cleanup();
});;

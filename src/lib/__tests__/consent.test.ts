import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CONSENT_CATEGORIES,
  CONSENT_STORAGE_KEY,
  CONSENT_VERSION,
  OPTIONAL_CONSENT_CATEGORIES,
  __resetConsentForTests,
  acceptAll,
  allChoices,
  clearConsent,
  currentChoices,
  defaultChoices,
  hasDecided,
  isGranted,
  readConsent,
  rejectAll,
  subscribeConsent,
  writeConsent,
} from "../consent";

describe("consent", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetConsentForTests();
  });

  afterEach(() => {
    // Mocks first: a test that makes `localStorage` throw would otherwise take
    // the teardown down with it, and every later test in the file.
    vi.restoreAllMocks();
    __resetConsentForTests();
    window.localStorage.clear();
  });

  describe("defaults", () => {
    it("grants nothing but the essentials before a decision", () => {
      expect(defaultChoices()).toEqual({
        necessary: true,
        analytics: false,
        errorTracking: false,
        performance: false,
      });
    });

    it("reports no decision when nothing is stored", () => {
      expect(hasDecided()).toBe(false);
      expect(readConsent()).toBeNull();
    });

    it.each(OPTIONAL_CONSENT_CATEGORIES)("denies %s before a decision", (category) => {
      expect(isGranted(category)).toBe(false);
    });

    it("always grants necessary", () => {
      expect(isGranted("necessary")).toBe(true);
      rejectAll();
      expect(isGranted("necessary")).toBe(true);
    });

    it("lists every category except necessary as optional", () => {
      expect(OPTIONAL_CONSENT_CATEGORIES).toEqual(["analytics", "errorTracking", "performance"]);
      expect(CONSENT_CATEGORIES).toContain("necessary");
    });
  });

  describe("recording a decision", () => {
    it("accepts everything", () => {
      acceptAll();
      expect(currentChoices()).toEqual(allChoices());
      expect(hasDecided()).toBe(true);
    });

    it("treats rejection as a decision, so the banner stops asking", () => {
      rejectAll();
      expect(hasDecided()).toBe(true);
      expect(isGranted("analytics")).toBe(false);
    });

    it("records a granular choice", () => {
      writeConsent({ necessary: true, analytics: true, errorTracking: false, performance: true });
      expect(isGranted("analytics")).toBe(true);
      expect(isGranted("errorTracking")).toBe(false);
      expect(isGranted("performance")).toBe(true);
    });

    it("stamps the decision with the version and a timestamp", () => {
      const record = acceptAll();
      expect(record.version).toBe(CONSENT_VERSION);
      expect(Number.isNaN(Date.parse(record.decidedAt))).toBe(false);
    });

    it("persists across a reload", () => {
      acceptAll();
      __resetConsentForTests(); // drops the in-memory cache, as a reload would
      expect(isGranted("analytics")).toBe(true);
    });

    it("refuses to let necessary be switched off", () => {
      writeConsent({ necessary: false, analytics: false, errorTracking: false, performance: false });
      expect(currentChoices().necessary).toBe(true);
    });
  });

  describe("re-prompting", () => {
    it("ignores a decision made against an older policy version", () => {
      window.localStorage.setItem(
        CONSENT_STORAGE_KEY,
        JSON.stringify({
          version: CONSENT_VERSION - 1,
          choices: allChoices(),
          decidedAt: new Date().toISOString(),
        }),
      );

      // A stale yes must not carry over: the question has changed.
      expect(hasDecided()).toBe(false);
      expect(isGranted("analytics")).toBe(false);
    });

    it("asks again after consent is withdrawn entirely", () => {
      acceptAll();
      clearConsent();
      expect(hasDecided()).toBe(false);
      expect(isGranted("analytics")).toBe(false);
    });
  });

  describe("unusable storage", () => {
    it.each([
      ["malformed JSON", "{not json"],
      ["a non-object", '"a string"'],
      ["a missing choices block", '{"version":1,"decidedAt":"2026-01-01T00:00:00Z"}'],
      ["a partial choices block", '{"version":1,"choices":{"necessary":true},"decidedAt":"x"}'],
      ["a non-boolean choice", '{"version":1,"choices":{"necessary":true,"analytics":"yes","errorTracking":false,"performance":false},"decidedAt":"x"}'],
      ["null", "null"],
    ])("treats %s as no decision", (_label, raw) => {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, raw);
      expect(hasDecided()).toBe(false);
      expect(isGranted("analytics")).toBe(false);
    });

    it("denies everything when localStorage cannot be read at all", () => {
      vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
        throw new Error("blocked");
      });

      expect(hasDecided()).toBe(false);
      expect(isGranted("analytics")).toBe(false);
    });

    it("keeps the decision in memory when it cannot be written", () => {
      const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("quota exceeded");
      });

      expect(() => acceptAll()).not.toThrow();
      // The session still honours the choice even though it could not be saved.
      expect(isGranted("analytics")).toBe(true);
      setItem.mockRestore();
    });
  });

  describe("subscriptions", () => {
    it("notifies on a new decision", () => {
      const listener = vi.fn();
      const unsubscribe = subscribeConsent(listener);

      acceptAll();
      expect(listener).toHaveBeenCalledTimes(1);

      unsubscribe();
      rejectAll();
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it("notifies on withdrawal", () => {
      acceptAll();
      const listener = vi.fn();
      subscribeConsent(listener);

      clearConsent();
      expect(listener).toHaveBeenCalledWith(null);
    });

    it("picks up a decision made in another tab", () => {
      const listener = vi.fn();
      subscribeConsent(listener);

      window.localStorage.setItem(
        CONSENT_STORAGE_KEY,
        JSON.stringify({
          version: CONSENT_VERSION,
          choices: allChoices(),
          decidedAt: new Date().toISOString(),
        }),
      );
      window.dispatchEvent(new StorageEvent("storage", { key: CONSENT_STORAGE_KEY }));

      expect(listener).toHaveBeenCalled();
      expect(isGranted("analytics")).toBe(true);
    });

    it("ignores storage events for other keys", () => {
      const listener = vi.fn();
      subscribeConsent(listener);

      window.dispatchEvent(new StorageEvent("storage", { key: "something.else" }));
      expect(listener).not.toHaveBeenCalled();
    });
  });
});

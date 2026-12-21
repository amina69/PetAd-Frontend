import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  __resetAnalyticsForTests,
  initAnalytics,
  reportError,
  trackEvent,
  trackTiming,
} from "../analytics";
import {
  __resetConsentForTests,
  acceptAll,
  clearConsent,
  rejectAll,
  writeConsent,
} from "../consent";

/**
 * The consent gate in front of the analytics sinks.
 *
 * These are the two acceptance criteria of issue #802, asserted at the network
 * boundary: nothing is sent before an opt-in, and withdrawal stops it at once.
 */
describe("analytics consent gate", () => {
  const sendBeacon = vi.fn();
  const fetchSpy = vi.fn(() => Promise.resolve(new Response(null)));

  const sent = () => sendBeacon.mock.calls.length + fetchSpy.mock.calls.length;

  const emitEverything = () => {
    trackEvent("page_view", { route: "/home" });
    trackTiming("custom_timing", 120);
    reportError(new Error("boom"));
  };

  beforeEach(() => {
    vi.stubEnv("VITE_ENABLE_ANALYTICS", "true");
    vi.stubEnv("VITE_ANALYTICS_ENDPOINT", "https://collector.example.com/v1");
    vi.stubGlobal("fetch", fetchSpy);
    Object.defineProperty(navigator, "sendBeacon", { value: sendBeacon, configurable: true });
    window.localStorage.clear();
    __resetConsentForTests();
    __resetAnalyticsForTests();
  });

  afterEach(() => {
    __resetAnalyticsForTests();
    __resetConsentForTests();
    window.localStorage.clear();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  describe("before an opt-in", () => {
    it("sends nothing at all while the question is unanswered", () => {
      initAnalytics();
      emitEverything();
      expect(sent()).toBe(0);
    });

    it("sends nothing after an explicit rejection", () => {
      rejectAll();
      initAnalytics();
      emitEverything();
      expect(sent()).toBe(0);
    });

    it("attaches no global error listeners before consent", () => {
      const addListener = vi.spyOn(window, "addEventListener");
      initAnalytics();

      expect(addListener).not.toHaveBeenCalledWith("error", expect.anything());
      expect(addListener).not.toHaveBeenCalledWith("unhandledrejection", expect.anything());
    });

    it("ignores a stored decision from an older policy version", () => {
      window.localStorage.setItem(
        "petad.consent",
        JSON.stringify({
          version: 0,
          choices: { necessary: true, analytics: true, errorTracking: true, performance: true },
          decidedAt: new Date().toISOString(),
        }),
      );

      initAnalytics();
      emitEverything();
      expect(sent()).toBe(0);
    });
  });

  describe("each category gates its own sink", () => {
    it("analytics alone lets events through and nothing else", () => {
      writeConsent({ necessary: true, analytics: true, errorTracking: false, performance: false });
      initAnalytics();

      trackEvent("page_view", { route: "/home" });
      expect(sent()).toBe(1);

      trackTiming("custom_timing", 120);
      reportError(new Error("boom"));
      expect(sent()).toBe(1);
    });

    it("performance alone lets timings through", () => {
      writeConsent({ necessary: true, analytics: false, errorTracking: false, performance: true });
      initAnalytics();

      trackTiming("custom_timing", 120);
      expect(sent()).toBe(1);

      trackEvent("page_view", { route: "/home" });
      expect(sent()).toBe(1);
    });

    it("errorTracking alone lets error reports through", () => {
      writeConsent({ necessary: true, analytics: false, errorTracking: true, performance: false });
      initAnalytics();

      reportError(new Error("boom"));
      expect(sent()).toBe(1);

      trackEvent("page_view", { route: "/home" });
      expect(sent()).toBe(1);
    });

    it("sends all three once everything is accepted", () => {
      acceptAll();
      initAnalytics();
      emitEverything();
      expect(sent()).toBe(3);
    });
  });

  describe("withdrawal takes effect immediately", () => {
    it("stops events the moment consent is withdrawn, with no reload", () => {
      acceptAll();
      initAnalytics();

      emitEverything();
      expect(sent()).toBe(3);

      vi.clearAllMocks();
      rejectAll();

      // Same module instance, same page: the next call must already be inert.
      emitEverything();
      expect(sent()).toBe(0);
    });

    it("stops a single category while the others keep running", () => {
      acceptAll();
      initAnalytics();
      vi.clearAllMocks();

      writeConsent({ necessary: true, analytics: false, errorTracking: true, performance: true });

      trackEvent("page_view", { route: "/home" });
      expect(sent()).toBe(0);

      reportError(new Error("boom"));
      expect(sent()).toBe(1);
    });

    it("detaches the global error listeners, rather than leaving them to no-op", () => {
      acceptAll();
      initAnalytics();

      const removeListener = vi.spyOn(window, "removeEventListener");
      rejectAll();

      expect(removeListener).toHaveBeenCalledWith("error", expect.anything());
      expect(removeListener).toHaveBeenCalledWith("unhandledrejection", expect.anything());
    });

    it("reports nothing from a window error once consent is withdrawn", () => {
      acceptAll();
      initAnalytics();
      rejectAll();
      vi.clearAllMocks();

      // Nothing is listening any more — that is the point — so absorb the
      // event here to keep jsdom from reporting it as an unhandled error.
      const absorb = (event: Event) => event.preventDefault();
      window.addEventListener("error", absorb);
      window.dispatchEvent(
        new ErrorEvent("error", { error: new Error("after withdrawal"), cancelable: true }),
      );
      window.removeEventListener("error", absorb);

      expect(sent()).toBe(0);
    });

    it("resumes when consent is granted again, without re-initialising", () => {
      rejectAll();
      initAnalytics();

      acceptAll();
      emitEverything();
      expect(sent()).toBe(3);
    });

    it("stops everything when the decision is cleared outright", () => {
      acceptAll();
      initAnalytics();
      vi.clearAllMocks();

      clearConsent();
      emitEverything();
      expect(sent()).toBe(0);
    });
  });

  it("stays inert when the build flag is off, however consent reads", () => {
    vi.stubEnv("VITE_ENABLE_ANALYTICS", "false");
    acceptAll();
    initAnalytics();
    emitEverything();
    expect(sent()).toBe(0);
  });
});

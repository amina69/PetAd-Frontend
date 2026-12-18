import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ErrorEvent } from "@sentry/react";

const sentryMocks = vi.hoisted(() => ({
  init: vi.fn(),
  captureException: vi.fn(),
}));

vi.mock("@sentry/react", () => ({
  init: sentryMocks.init,
  captureException: sentryMocks.captureException,
}));

import {
  __resetErrorTrackingForTests,
  getErrorTrackingEnvironment,
  getErrorTrackingRelease,
  initErrorTracking,
  isErrorTrackingEnabled,
  reportBoundaryError,
  scrubEvent,
} from "../errorTracking";

function piiEvent(): ErrorEvent {
  return {
    type: undefined,
    message: "Upload failed for jane@example.com file passport-jane-doe.pdf",
    user: {
      id: "user-1",
      email: "jane@example.com",
      username: "jane@example.com",
    },
    request: {
      url: "https://api.example.com/upload?token=secret&email=jane@example.com",
      query_string: "token=secret&email=jane@example.com",
      cookies: { session: "abc123", auth_token: "jwt-secret" },
      data: JSON.stringify({ password: "hunter2", email: "jane@example.com" }),
      headers: {
        Authorization: "Bearer secret-token",
        Cookie: "auth_token=jwt-secret",
        "Content-Type": "application/json",
        "X-User-Email": "jane@example.com",
      },
    },
    extra: {
      email: "jane@example.com",
      documentName: "passport-jane-doe.pdf",
      fileName: "passport-jane-doe.pdf",
      petId: "pet-42",
      nested: { phone: "+234 801 234 5678", note: "contact jane@example.com" },
    },
    tags: { route: "/documents", email: "jane@example.com" },
    contexts: { react: { componentStack: "at DocumentUpload (passport-jane-doe.pdf)" } },
    breadcrumbs: [
      {
        category: "xhr",
        message: "POST /documents for jane@example.com",
        data: { body: '{"password":"hunter2"}', url: "https://api.example.com/x?token=secret" },
      },
    ],
    exception: {
      values: [
        {
          type: "Error",
          value: "Rejected jane@example.com document passport-jane-doe.pdf",
          stacktrace: {
            frames: [
              {
                filename: "src/upload.ts",
                vars: { password: "hunter2", email: "jane@example.com" },
              },
            ],
          },
        },
      ],
    },
    release: "petad-frontend@1.2.3",
    environment: "production",
  };
}

describe("error tracking", () => {
  const sendBeacon = vi.fn();
  const fetchSpy = vi.fn(() => Promise.resolve(new Response(null)));

  beforeEach(() => {
    __resetErrorTrackingForTests();
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchSpy);
    Object.defineProperty(navigator, "sendBeacon", { value: sendBeacon, configurable: true });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    __resetErrorTrackingForTests();
  });

  describe("gating", () => {
    it("does not initialise or make network calls when the DSN is missing", () => {
      vi.stubEnv("VITE_ENABLE_ANALYTICS", "true");
      vi.stubEnv("VITE_SENTRY_DSN", "");

      expect(isErrorTrackingEnabled()).toBe(false);
      expect(initErrorTracking()).toBe(false);
      expect(sentryMocks.init).not.toHaveBeenCalled();
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(sendBeacon).not.toHaveBeenCalled();
    });

    it("does not initialise or make network calls without analytics consent", () => {
      vi.stubEnv("VITE_SENTRY_DSN", "https://key@o0.ingest.sentry.io/1");
      vi.stubEnv("VITE_ENABLE_ANALYTICS", "false");

      expect(isErrorTrackingEnabled()).toBe(false);
      expect(initErrorTracking()).toBe(false);
      expect(sentryMocks.init).not.toHaveBeenCalled();
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(sendBeacon).not.toHaveBeenCalled();
    });

    it("initialises with release, environment and a scrubbing beforeSend when both are set", () => {
      vi.stubEnv("VITE_SENTRY_DSN", "https://key@o0.ingest.sentry.io/1");
      vi.stubEnv("VITE_ENABLE_ANALYTICS", "true");
      vi.stubEnv("MODE", "production");
      vi.stubEnv("VITE_SENTRY_RELEASE", "petad-frontend@1.2.3");

      expect(initErrorTracking()).toBe(true);
      expect(sentryMocks.init).toHaveBeenCalledTimes(1);
      const options = sentryMocks.init.mock.calls[0][0];
      expect(options.dsn).toBe("https://key@o0.ingest.sentry.io/1");
      expect(options.release).toBe("petad-frontend@1.2.3");
      expect(options.environment).toBe("production");
      expect(options.sendDefaultPii).toBe(false);

      const event = options.beforeSend(piiEvent());
      expect(event.request.data).toBe("[redacted]");
      expect(event.request.cookies).toBe("[redacted]");
      expect(JSON.stringify(event)).not.toMatch(
        /jane@example\.com|passport-jane-doe\.pdf|hunter2|secret-token|abc123|jwt-secret|801 234/,
      );
    });

    it("falls back to app version and mode when release/environment are unset", () => {
      vi.stubEnv("VITE_SENTRY_RELEASE", "");
      vi.stubEnv("VITE_SENTRY_ENVIRONMENT", "");
      vi.stubEnv("VITE_APP_VERSION", "2.0.0");
      vi.stubEnv("MODE", "staging");

      expect(getErrorTrackingRelease()).toBe("petad-frontend@2.0.0");
      expect(getErrorTrackingEnvironment()).toBe("staging");
    });
  });

  describe("scrubEvent (PII stripping)", () => {
    it("strips PII keys, request bodies, cookies, emails and document names", () => {
      const scrubbed = scrubEvent(piiEvent());
      const serialized = JSON.stringify(scrubbed);

      expect(scrubbed.request?.data).toBe("[redacted]");
      expect(scrubbed.request?.cookies).toBe("[redacted]");
      expect(scrubbed.request?.headers?.Authorization).toBe("[redacted]");
      expect(scrubbed.request?.headers?.Cookie).toBe("[redacted]");
      expect(scrubbed.request?.headers?.["Content-Type"]).toBe("application/json");
      expect(scrubbed.request?.headers?.["X-User-Email"]).toBe("[redacted]");
      expect(scrubbed.request?.query_string).not.toContain("secret");
      expect(scrubbed.user?.email).toBe("[redacted]");
      expect(scrubbed.user?.id).toBe("user-1");
      expect(scrubbed.extra?.email).toBe("[redacted]");
      expect(scrubbed.extra?.documentName).toBe("[redacted]");
      expect(scrubbed.extra?.fileName).toBe("[redacted]");
      expect(scrubbed.extra?.petId).toBe("pet-42");
      expect(scrubbed.extra?.nested).toEqual({
        phone: "[redacted]",
        note: "[redacted]",
      });
      expect(scrubbed.tags?.email).toBe("[redacted]");
      expect(scrubbed.tags?.route).toBe("/documents");
      expect(scrubbed.exception?.values?.[0].stacktrace?.frames?.[0].vars).toBeUndefined();
      expect(scrubbed.exception?.values?.[0].value).not.toContain(".pdf");
      expect(scrubbed.release).toBe("petad-frontend@1.2.3");
      expect(scrubbed.environment).toBe("production");

      expect(serialized).not.toMatch(
        /jane@example\.com|passport-jane-doe\.pdf|hunter2|secret-token|abc123|jwt-secret|801 234|token=secret/,
      );
    });
  });

  describe("ErrorBoundary reporting", () => {
    it("does nothing before initialisation", () => {
      reportBoundaryError(new Error("boom"));
      expect(sentryMocks.captureException).not.toHaveBeenCalled();
    });

    it("reports the error with a scrubbed component stack when enabled", () => {
      vi.stubEnv("VITE_SENTRY_DSN", "https://key@o0.ingest.sentry.io/1");
      vi.stubEnv("VITE_ENABLE_ANALYTICS", "true");
      initErrorTracking();

      reportBoundaryError(new Error("render failed for jane@example.com"), {
        componentStack: "at DocumentUpload (passport-jane-doe.pdf)",
      });

      expect(sentryMocks.captureException).toHaveBeenCalledTimes(1);
      const [error, context] = sentryMocks.captureException.mock.calls[0];
      expect(error).toBeInstanceOf(Error);
      expect(context.contexts.react.componentStack).not.toContain("passport-jane-doe.pdf");
    });
  });
});

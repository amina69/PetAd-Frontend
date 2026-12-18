import * as Sentry from "@sentry/react";
import type { Breadcrumb, ErrorEvent } from "@sentry/react";
import { isAnalyticsEnabled } from "./analytics";
import { logger } from "./logger";
import { REDACTED, scrubString, scrubValue } from "./scrub";

/**
 * Privacy-gated error tracking (issue #171).
 *
 * - Initialised only when `VITE_SENTRY_DSN` is set AND analytics consent is
 *   given (`VITE_ENABLE_ANALYTICS === 'true'`, issue #197). When either is
 *   missing, `initErrorTracking` is a no-op and no tracking network call is
 *   made.
 * - Every event passes through `scrubEvent` before it leaves the browser
 *   (issue #97): request bodies and cookies are redacted wholesale, and
 *   emails, document names and sensitive keys are scrubbed from messages,
 *   headers, user data, extras, contexts, tags, exceptions and breadcrumbs.
 * - Events carry the app release and environment.
 */

const SENSITIVE_HEADER =
  /authorization|proxy-authorization|cookie|set-cookie|x-api-key|api-key/i;

let initialised = false;
let active = false;

function getDsn(): string | undefined {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (typeof dsn !== "string") return undefined;
  const trimmed = dsn.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/** Release identifier attached to every error event. */
export function getErrorTrackingRelease(): string {
  const release = import.meta.env.VITE_SENTRY_RELEASE;
  if (typeof release === "string" && release.trim().length > 0) {
    return release.trim();
  }
  const version = import.meta.env.VITE_APP_VERSION;
  return `petad-frontend@${typeof version === "string" && version.trim() ? version.trim() : "0.0.0"}`;
}

/** Deployment environment attached to every error event. */
export function getErrorTrackingEnvironment(): string {
  const environment = import.meta.env.VITE_SENTRY_ENVIRONMENT;
  if (typeof environment === "string" && environment.trim().length > 0) {
    return environment.trim();
  }
  return import.meta.env.MODE || "development";
}

/** True only when both a DSN and analytics consent are present. */
export function isErrorTrackingEnabled(): boolean {
  return getDsn() !== undefined && isAnalyticsEnabled();
}

function scrubText(value: string): string {
  return scrubString(value);
}

function scrubHeaders(headers: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers)) {
    out[key] = SENSITIVE_HEADER.test(key) ? REDACTED : scrubText(String(value));
  }
  return out;
}

function scrubBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb {
  const clean: Breadcrumb = { ...breadcrumb };
  if (clean.message) clean.message = scrubText(clean.message);
  if (clean.data) clean.data = scrubValue(clean.data) as Record<string, unknown>;
  return clean;
}

/**
 * Removes PII from a Sentry event before transmission.
 *
 * Exported for unit tests and used as Sentry's `beforeSend`.
 */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  const clean: ErrorEvent = { ...event };

  if (clean.message) clean.message = scrubText(clean.message);
  if (clean.user) clean.user = scrubValue(clean.user) as ErrorEvent["user"];
  if (clean.extra) clean.extra = scrubValue(clean.extra) as ErrorEvent["extra"];
  if (clean.contexts) {
    clean.contexts = scrubValue(clean.contexts) as ErrorEvent["contexts"];
  }
  if (clean.tags) clean.tags = scrubValue(clean.tags) as ErrorEvent["tags"];
  if (clean.breadcrumbs) {
    clean.breadcrumbs = clean.breadcrumbs.map(scrubBreadcrumb);
  }

  if (clean.request) {
    const request: Record<string, unknown> = { ...clean.request };
    // Never send request bodies (may contain documents, passwords, free text).
    if ("data" in request) request.data = REDACTED;
    if ("cookies" in request) request.cookies = REDACTED;
    if (request.headers && typeof request.headers === "object") {
      request.headers = scrubHeaders(request.headers as Record<string, string>);
    }
    if (typeof request.query_string === "string") {
      request.query_string = scrubString(request.query_string);
    }
    if (typeof request.url === "string") {
      request.url = scrubText(request.url);
    }
    clean.request = request as ErrorEvent["request"];
  }

  if (clean.exception?.values) {
    clean.exception = {
      ...clean.exception,
      values: clean.exception.values.map((value) => {
        const exception = { ...value };
        if (typeof exception.value === "string") {
          exception.value = scrubText(exception.value);
        }
        if (exception.stacktrace?.frames) {
          exception.stacktrace = {
            ...exception.stacktrace,
            frames: exception.stacktrace.frames.map((frame) => {
              if (frame.vars) {
                const copy = { ...frame };
                delete copy.vars;
                return copy;
              }
              return frame;
            }),
          };
        }
        return exception;
      }),
    };
  }

  return clean;
}

export interface InitErrorTrackingOptions {
  /** Override DSN (defaults to `VITE_SENTRY_DSN`). */
  dsn?: string;
  /** Override consent check (defaults to the analytics flag). */
  consent?: boolean;
  release?: string;
  environment?: string;
}

/**
 * Initialises Sentry when a DSN and analytics consent are both present.
 * Returns true when error tracking is active.
 */
export function initErrorTracking(options: InitErrorTrackingOptions = {}): boolean {
  if (initialised) return active;

  const dsn = options.dsn ?? getDsn();
  const consent = options.consent ?? isAnalyticsEnabled();
  if (!dsn || !consent) return false;

  try {
    Sentry.init({
      dsn,
      release: options.release ?? getErrorTrackingRelease(),
      environment: options.environment ?? getErrorTrackingEnvironment(),
      sendDefaultPii: false,
      beforeSend(event) {
        if (!active) return null;
        return scrubEvent(event);
      },
    });
    initialised = true;
    active = true;
  } catch (error) {
    logger.error("[errorTracking] failed to initialise", error);
    return false;
  }

  return active;
}

/** Reports an error caught by the React ErrorBoundary (issue #69). */
export function reportBoundaryError(
  error: unknown,
  context: { componentStack?: string | null } = {},
): void {
  if (!active) return;
  const err = error instanceof Error ? error : new Error(String(error));
  Sentry.captureException(err, {
    contexts: {
      react: {
        componentStack: context.componentStack ? scrubText(context.componentStack) : undefined,
      },
    },
  });
}

/** Test-only: reset module state. */
export function __resetErrorTrackingForTests(): void {
  initialised = false;
  active = false;
}

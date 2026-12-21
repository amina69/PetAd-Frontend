/**
 * Cookie and analytics consent.
 *
 * The rule this module exists to enforce: nothing non-essential runs until the
 * visitor has opted in, and switching a category off stops it again straight
 * away. So the default is "everything off", reached by *every* failure path —
 * no stored record, unreadable storage, malformed JSON, or a record written
 * against an older policy. There is no code path on which an unanswered
 * question is treated as a yes.
 *
 * This module has no React and no analytics imports: `analytics.ts` reads
 * consent, never the other way round.
 */

/**
 * Bump when a category is added, removed, or its meaning changes.
 *
 * A stored decision carrying a different version is treated as no decision at
 * all, so the banner asks again rather than carrying over an answer to a
 * question that is no longer the same question.
 */
export const CONSENT_VERSION = 1;

export const CONSENT_STORAGE_KEY = "petad.consent";

/**
 * The categories, in the order the UI lists them.
 *
 * `necessary` is here to be shown and explained, not to be chosen: it covers
 * the session token and the consent record itself, and is always granted.
 */
export const CONSENT_CATEGORIES = ["necessary", "analytics", "errorTracking", "performance"] as const;

export type ConsentCategory = (typeof CONSENT_CATEGORIES)[number];

/** The categories a visitor can actually turn on and off. */
export const OPTIONAL_CONSENT_CATEGORIES = CONSENT_CATEGORIES.filter(
  (category): category is Exclude<ConsentCategory, "necessary"> => category !== "necessary",
);

export type ConsentChoices = Record<ConsentCategory, boolean>;

export interface ConsentRecord {
  version: number;
  choices: ConsentChoices;
  /** ISO timestamp of the decision, so a record's age can be audited. */
  decidedAt: string;
}

/** Everything off but the essentials. The state before any decision. */
export function defaultChoices(): ConsentChoices {
  return { necessary: true, analytics: false, errorTracking: false, performance: false };
}

/** Everything on. */
export function allChoices(): ConsentChoices {
  return { necessary: true, analytics: true, errorTracking: true, performance: true };
}

let cached: ConsentRecord | null = null;
let loaded = false;
const listeners = new Set<(record: ConsentRecord | null) => void>();

function storage(): Storage | null {
  try {
    // Access can throw outright in a sandboxed frame or with cookies blocked,
    // so the guard has to be a try/catch and not a typeof check.
    return window.localStorage;
  } catch {
    return null;
  }
}

function isConsentRecord(value: unknown): value is ConsentRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Partial<ConsentRecord>;
  if (typeof record.version !== "number") return false;
  if (typeof record.decidedAt !== "string") return false;
  if (typeof record.choices !== "object" || record.choices === null) return false;

  // Every category must be present and boolean: a partial record would leave a
  // category undefined, and `undefined` is not a decision.
  return CONSENT_CATEGORIES.every(
    (category) => typeof (record.choices as Record<string, unknown>)[category] === "boolean",
  );
}

/**
 * Reads the stored decision, or `null` when there is not a usable one.
 *
 * Returns `null` — meaning "ask again" — for every unusable case: nothing
 * stored, storage unreadable, JSON malformed, shape wrong, or a version that
 * does not match {@link CONSENT_VERSION}.
 */
export function readConsent(): ConsentRecord | null {
  if (loaded) return cached;
  loaded = true;
  cached = null;

  const store = storage();
  if (!store) return null;

  try {
    const raw = store.getItem(CONSENT_STORAGE_KEY);
    if (raw === null) return null;

    const parsed: unknown = JSON.parse(raw);
    if (!isConsentRecord(parsed)) return null;
    if (parsed.version !== CONSENT_VERSION) return null;

    // `necessary` is not the visitor's to revoke, whatever the record says.
    cached = { ...parsed, choices: { ...parsed.choices, necessary: true } };
    return cached;
  } catch {
    return null;
  }
}

/** Stores a decision and notifies subscribers. Succeeds in memory even if storage fails. */
export function writeConsent(choices: ConsentChoices): ConsentRecord {
  const record: ConsentRecord = {
    version: CONSENT_VERSION,
    choices: { ...choices, necessary: true },
    decidedAt: new Date().toISOString(),
  };

  cached = record;
  loaded = true;

  const store = storage();
  if (store) {
    try {
      store.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Private browsing or a full quota. The decision still holds for this
      // session; the visitor is simply asked again next time.
    }
  }

  notify();
  return record;
}

/** True once a usable decision exists for the current policy version. */
export function hasDecided(): boolean {
  return readConsent() !== null;
}

/**
 * Whether a category may run right now.
 *
 * The only question any caller should need to ask. Undecided means `false` for
 * everything except `necessary`.
 */
export function isGranted(category: ConsentCategory): boolean {
  if (category === "necessary") return true;
  return readConsent()?.choices[category] === true;
}

/** The current choices, defaulting to everything-off when undecided. */
export function currentChoices(): ConsentChoices {
  return readConsent()?.choices ?? defaultChoices();
}

/** Accepts every category. */
export function acceptAll(): ConsentRecord {
  return writeConsent(allChoices());
}

/** Rejects everything optional — a decision, so the banner stops asking. */
export function rejectAll(): ConsentRecord {
  return writeConsent(defaultChoices());
}

/**
 * Forgets the decision entirely, so the banner asks again.
 *
 * Used by "withdraw consent" and by tests. Clearing is a withdrawal, so
 * subscribers are told immediately.
 */
export function clearConsent(): void {
  cached = null;
  loaded = true;

  const store = storage();
  if (store) {
    try {
      store.removeItem(CONSENT_STORAGE_KEY);
    } catch {
      // Nothing to do: the in-memory state is already cleared.
    }
  }

  notify();
}

function notify(): void {
  for (const listener of [...listeners]) {
    listener(cached);
  }
}

/**
 * Subscribes to consent changes.
 *
 * This is what makes withdrawal immediate: a sink that has already started
 * listens here and shuts itself down the moment its category is revoked,
 * rather than checking again on its next event.
 *
 * Also listens for `storage` events, so turning analytics off in one tab stops
 * it in the others as well.
 */
export function subscribeConsent(listener: (record: ConsentRecord | null) => void): () => void {
  listeners.add(listener);

  if (listeners.size === 1 && typeof window !== "undefined") {
    window.addEventListener("storage", handleStorageEvent);
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorageEvent);
    }
  };
}

function handleStorageEvent(event: StorageEvent): void {
  if (event.key !== null && event.key !== CONSENT_STORAGE_KEY) return;

  // Re-read from storage rather than trusting the event's payload.
  loaded = false;
  readConsent();
  notify();
}

/** Test-only: drops the in-memory cache so the next read hits storage. */
export function __resetConsentForTests(): void {
  cached = null;
  loaded = false;
  listeners.clear();
  if (typeof window !== "undefined") {
    window.removeEventListener("storage", handleStorageEvent);
  }
}

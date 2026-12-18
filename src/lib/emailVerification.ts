import { CURRENT_USER_STORAGE_KEY } from "../hooks/useCurrentUser";

export const EMAIL_VERIFICATION_EVENT = "petad:email-verification-change";

type StoredUserRecord = Record<string, unknown>;

function parseStoredUser(raw: string | null): StoredUserRecord | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    return parsed as StoredUserRecord;
  } catch {
    return null;
  }
}

function findStoredUser(): { storage: Storage; record: StoredUserRecord } | null {
  if (typeof window === "undefined") return null;
  for (const storage of [window.localStorage, window.sessionStorage]) {
    const record = parseStoredUser(storage.getItem(CURRENT_USER_STORAGE_KEY));
    if (record) return { storage, record };
  }
  return null;
}

function readVerificationFlag(record: StoredUserRecord): boolean | undefined {
  const candidates = [
    record.emailVerified,
    record.isEmailVerified,
    record.email_verified,
    record.isVerified,
    record.verified,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "boolean") return candidate;
  }
  return undefined;
}

export function readIsEmailVerified(): boolean {
  const found = findStoredUser();
  if (!found) return true;
  return readVerificationFlag(found.record) !== false;
}

export class EmailVerificationRequiredError extends Error {
  readonly code = "EMAIL_VERIFICATION_REQUIRED";
  readonly verificationUrl = "/verify-email";
  readonly action: string;

  constructor(action = "continue") {
    super(`Verify your email address to ${action}.`);
    this.name = "EmailVerificationRequiredError";
    this.action = action;
  }
}

export function assertEmailVerified(action = "continue"): void {
  if (!readIsEmailVerified()) {
    throw new EmailVerificationRequiredError(action);
  }
}

export function getStoredVerificationEmail(): string {
  const found = findStoredUser();
  const email = found?.record.email;
  return typeof email === "string" ? email.trim() : "";
}

function notifyVerificationChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(EMAIL_VERIFICATION_EVENT));
}

export function markEmailVerified(): void {
  if (typeof window === "undefined") return;
  let changed = false;
  for (const storage of [window.localStorage, window.sessionStorage]) {
    const record = parseStoredUser(storage.getItem(CURRENT_USER_STORAGE_KEY));
    if (!record) continue;
    const updated = {
      ...record,
      emailVerified: true,
      isEmailVerified: true,
      email_verified: true,
    };
    storage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(updated));
    changed = true;
  }
  if (changed) notifyVerificationChange();
}

export function subscribeEmailVerification(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CURRENT_USER_STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener(EMAIL_VERIFICATION_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EMAIL_VERIFICATION_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

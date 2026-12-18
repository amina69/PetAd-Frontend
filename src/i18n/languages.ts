export const LANGUAGE_STORAGE_KEY = "petad.language";

/**
 * Supported locales, labelled by their own name (endonym) so users can find
 * their language even when the interface is in another one.
 */
export const SUPPORTED_LANGUAGES = [
  { code: "en", name: "English" },
  { code: "es", name: "Español" },
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number]["code"];

export const DEFAULT_LANGUAGE: SupportedLanguage = "en";

const SUPPORTED_CODES = new Set<string>(
  SUPPORTED_LANGUAGES.map(({ code }) => code),
);

export function isSupportedLanguage(
  value: unknown,
): value is SupportedLanguage {
  return typeof value === "string" && SUPPORTED_CODES.has(value);
}

/** Map a BCP 47 tag such as "es-MX" to a supported language code. */
export function normalizeLanguage(
  value: string | null | undefined,
): SupportedLanguage | null {
  if (!value) return null;

  const tag = value.trim().toLowerCase();
  if (!tag) return null;

  if (isSupportedLanguage(tag)) return tag;

  const base = tag.split(/[-_]/)[0];
  return isSupportedLanguage(base) ? base : null;
}

function browserLanguages(): readonly string[] | undefined {
  if (typeof navigator === "undefined") return undefined;
  if (navigator.languages?.length) return navigator.languages;
  return navigator.language ? [navigator.language] : undefined;
}

/** Pick the first supported language from the browser's preference list. */
export function detectBrowserLanguage(
  languages: readonly string[] | undefined = browserLanguages(),
): SupportedLanguage | null {
  if (!languages) return null;

  for (const tag of languages) {
    const match = normalizeLanguage(tag);
    if (match) return match;
  }

  return null;
}

/** Read the saved choice. Storage can be blocked or throw in private mode. */
export function readStoredLanguage(): SupportedLanguage | null {
  if (typeof window === "undefined") return null;

  try {
    return normalizeLanguage(
      window.localStorage.getItem(LANGUAGE_STORAGE_KEY),
    );
  } catch {
    return null;
  }
}

/** Save the choice. Failures are ignored; the in-memory choice still applies. */
export function writeStoredLanguage(language: SupportedLanguage): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Ignore quota and security errors.
  }
}

/** Stored choice first, then browser preference, then English. */
export function getInitialLanguage(): SupportedLanguage {
  return readStoredLanguage() ?? detectBrowserLanguage() ?? DEFAULT_LANGUAGE;
}

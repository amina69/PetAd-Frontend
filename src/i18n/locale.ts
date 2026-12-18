/**
 * Locale helpers shared by the active-language store, `useLocale()` and the
 * pure formatting utilities. Keeping the language in a tiny module avoids a
 * circular import between `src/i18n/index.ts` and `src/lib/date.ts`.
 */

const INTL_LOCALE_BY_LANGUAGE: Record<string, string> = {
  en: "en-US",
  "en-XA": "en-US",
  es: "es-ES",
  fr: "fr-FR",
};

let activeLanguage = "en";

export function normalizeLanguage(language?: string | null): string {
  if (!language) return "en";
  if (language.toLowerCase() === "en-xa") return "en-XA";
  return language;
}

export function setActiveLanguage(language?: string | null): void {
  activeLanguage = normalizeLanguage(language);
}

export function getActiveLanguage(): string {
  return activeLanguage;
}

/** BCP-47 tag for Intl.* APIs based on an i18next language code. */
export function intlLocaleFor(language: string = activeLanguage): string {
  const normalized = normalizeLanguage(language);
  return INTL_LOCALE_BY_LANGUAGE[normalized] ?? normalized;
}

export function getActiveIntlLocale(): string {
  return intlLocaleFor(activeLanguage);
}

/**
 * First day of the week for a locale: 0 = Sunday, 1 = Monday, ... 6 = Saturday.
 * Uses Intl week info when available, with a small regional fallback.
 */
export function firstDayOfWeekFor(locale: string): number {
  try {
    const intlLocale = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const info =
      typeof intlLocale.getWeekInfo === "function"
        ? intlLocale.getWeekInfo()
        : intlLocale.weekInfo;
    if (info && typeof info.firstDay === "number") {
      // Intl reports 1 = Monday ... 7 = Sunday; Date#getDay uses 0 = Sunday.
      return info.firstDay % 7;
    }
  } catch {
    // fall through to the regional fallback
  }

  return /^en-(US|CA|PH|AU|NZ)/i.test(locale) || /^es-(US|MX)/i.test(locale) ? 0 : 1;
}

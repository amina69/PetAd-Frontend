import { useMemo, useSyncExternalStore } from "react";
import i18n from "../i18n";
import {
  firstDayOfWeekFor,
  intlLocaleFor,
  normalizeLanguage,
} from "../i18n/locale";

export interface LocaleContext {
  /** i18next language code, e.g. "en" or "es". */
  language: string;
  /** BCP-47 locale tag passed to every Intl.* call, e.g. "en-US" or "es-ES". */
  locale: string;
  /** 0 = Sunday, 1 = Monday, ... 6 = Saturday. */
  firstDayOfWeek: number;
}

function subscribe(onStoreChange: () => void): () => void {
  i18n.on("languageChanged", onStoreChange);
  return () => {
    i18n.off("languageChanged", onStoreChange);
  };
}

function getLanguageSnapshot(): string {
  return normalizeLanguage(i18n.resolvedLanguage ?? i18n.language);
}

function getServerSnapshot(): string {
  return "en";
}

/**
 * Single source for the active locale in React components. Re-renders when
 * i18next changes language, so dates, numbers and currencies update live.
 */
export function useLocale(): LocaleContext {
  const language = useSyncExternalStore(
    subscribe,
    getLanguageSnapshot,
    getServerSnapshot,
  );

  return useMemo(() => {
    const locale = intlLocaleFor(language);
    return {
      language,
      locale,
      firstDayOfWeek: firstDayOfWeekFor(locale),
    };
  }, [language]);
}

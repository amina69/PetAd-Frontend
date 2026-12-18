import { useEffect, useId, useState, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../hooks/useAuth";
import { fetchProfile, updateProfileLanguage } from "../../api/profileService";
import { logger } from "../../lib/logger";
import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  normalizeLanguage,
  readStoredLanguage,
  writeStoredLanguage,
  type SupportedLanguage,
} from "../../i18n/languages";

interface LanguageSwitcherProps {
  className?: string;
}

const baseClassName =
  "rounded-md border border-gray-200 bg-white px-2 py-1 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200";

/**
 * Language picker. Shows each language by its own name, saves the choice in
 * localStorage, and syncs it to the user's profile when signed in.
 */
export function LanguageSwitcher({ className = "" }: LanguageSwitcherProps) {
  const { t, i18n } = useTranslation();
  const selectId = useId();
  const { isAuthenticated } = useAuth();
  const [language, setLanguage] = useState<SupportedLanguage>(
    () =>
      normalizeLanguage(i18n.resolvedLanguage ?? i18n.language) ??
      DEFAULT_LANGUAGE,
  );

  useEffect(() => {
    const onLanguageChanged = (next: string) => {
      setLanguage(normalizeLanguage(next) ?? DEFAULT_LANGUAGE);
    };

    i18n.on("languageChanged", onLanguageChanged);
    onLanguageChanged(i18n.resolvedLanguage ?? i18n.language);

    return () => {
      i18n.off("languageChanged", onLanguageChanged);
    };
  }, [i18n]);

  // On a new device (no local choice yet), restore the signed-in user's
  // saved profile language so the choice follows them across devices.
  useEffect(() => {
    if (!isAuthenticated || readStoredLanguage()) return;

    let cancelled = false;

    const loadProfileLanguage = async () => {
      try {
        const profile = await fetchProfile();
        const remote = normalizeLanguage(profile.language);
        if (cancelled || !remote) return;

        writeStoredLanguage(remote);
        await i18n.changeLanguage(remote);
      } catch (error) {
        logger.warn("Could not load language from profile", error);
      }
    };

    void loadProfileLanguage();

    return () => {
      cancelled = true;
    };
  }, [i18n, isAuthenticated]);

  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const next = normalizeLanguage(event.target.value);
    if (!next) return;

    setLanguage(next);
    writeStoredLanguage(next);
    void i18n.changeLanguage(next);

    if (isAuthenticated) {
      void updateProfileLanguage(next).catch((error: unknown) => {
        logger.warn("Could not save language to profile", error);
      });
    }
  };

  return (
    <div className={`inline-flex items-center gap-2 ${className}`.trim()}>
      <label className="sr-only" htmlFor={selectId}>
        {t("language")}
      </label>
      <select
        id={selectId}
        aria-label={t("language")}
        value={language}
        onChange={handleChange}
        className={baseClassName}
      >
        {SUPPORTED_LANGUAGES.map(({ code, name }) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
}

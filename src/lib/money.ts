import { getActiveIntlLocale } from "../i18n/locale";

/**
 * Locale-aware number, currency and percent formatting (issue #131).
 * Every Intl.NumberFormat call receives an explicit locale so switching the
 * app language updates output live without a page reload.
 */

export function formatNumber(
  value: number,
  locale: string = getActiveIntlLocale(),
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

export function formatMoney(
  amount: number,
  currency: string,
  locale: string = getActiveIntlLocale(),
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    ...options,
  }).format(amount);
}

/** Alias kept for callers that prefer the explicit currency wording. */
export const formatCurrency = formatMoney;

export function formatPercent(
  ratio: number,
  locale: string = getActiveIntlLocale(),
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
    ...options,
  }).format(ratio);
}

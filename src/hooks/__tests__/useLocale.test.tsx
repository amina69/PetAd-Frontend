import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import i18n from "../../i18n";
import { useLocale } from "../useLocale";
import { formatNumber } from "../../lib/money";
import { formatDate } from "../../lib/date";

describe("useLocale", () => {
  afterEach(async () => {
    await act(async () => {
      await i18n.changeLanguage("en");
    });
  });

  it("updates locale and first day of week when the language changes", async () => {
    const { result } = renderHook(() => useLocale());

    expect(result.current.locale).toBe("en-US");
    expect(result.current.firstDayOfWeek).toBe(0);
    expect(formatDate("2024-01-15")).toBe("Jan 15, 2024");
    expect(formatNumber(1234.5)).toBe("1,234.5");

    await act(async () => {
      await i18n.changeLanguage("es");
    });

    expect(result.current.locale).toBe("es-ES");
    expect(result.current.firstDayOfWeek).toBe(1);
    expect(formatDate("2024-01-15")).toBe("15 ene 2024");
    expect(formatNumber(1234.5)).toBe("1234,5");
  });
});

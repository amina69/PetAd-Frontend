import { describe, expect, it } from "vitest";
import { formatCurrency, formatMoney, formatNumber, formatPercent } from "../money";

describe("money utilities", () => {
  it("formats numbers with an explicit locale", () => {
    expect(formatNumber(1234.5, "en-US")).toBe("1,234.5");
    expect(formatNumber(1234.5, "es-ES")).toBe("1234,5");
  });

  it("formats currency with an explicit locale", () => {
    expect(formatMoney(1234.5, "USD", "en-US")).toContain("$");
    expect(formatMoney(1234.5, "EUR", "es-ES")).toContain("€");
    expect(formatCurrency(10, "USD", "en-US")).toContain("$");
  });

  it("formats percents with an explicit locale", () => {
    expect(formatPercent(0.25, "en-US")).toBe("25%");
    expect(formatPercent(0.25, "es-ES")).toContain("25");
  });
});

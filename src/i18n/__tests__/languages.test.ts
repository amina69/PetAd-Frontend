import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  detectBrowserLanguage,
  getInitialLanguage,
  normalizeLanguage,
  readStoredLanguage,
  writeStoredLanguage,
} from "../languages";

describe("language helpers", () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("normalizes region tags to a supported language", () => {
    expect(normalizeLanguage("es-MX")).toBe("es");
    expect(normalizeLanguage("en_GB")).toBe("en");
    expect(normalizeLanguage("EN")).toBe("en");
  });

  it("rejects unsupported and empty values", () => {
    expect(normalizeLanguage("fr-FR")).toBeNull();
    expect(normalizeLanguage("")).toBeNull();
    expect(normalizeLanguage(null)).toBeNull();
  });

  it("detects the first supported browser language", () => {
    expect(detectBrowserLanguage(["fr-FR", "es-AR", "en-US"])).toBe("es");
    expect(detectBrowserLanguage(["fr-FR", "de"])).toBeNull();
    expect(detectBrowserLanguage(["en-US"])).toBe("en");
  });

  it("stores and reads the saved choice", () => {
    expect(readStoredLanguage()).toBeNull();

    writeStoredLanguage("es");

    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("es");
    expect(readStoredLanguage()).toBe("es");
  });

  it("ignores an unsupported stored value", () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "xx");

    expect(readStoredLanguage()).toBeNull();
  });

  it("survives localStorage throwing", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(readStoredLanguage()).toBeNull();
    expect(() => writeStoredLanguage("es")).not.toThrow();
  });

  it("prefers the stored choice over browser detection", () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "es");
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);

    expect(getInitialLanguage()).toBe("es");
  });

  it("falls back to the browser language, then English", () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr-FR", "es"]);
    expect(getInitialLanguage()).toBe("es");

    vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr-FR"]);
    expect(getInitialLanguage()).toBe(DEFAULT_LANGUAGE);
  });
});

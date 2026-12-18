import { afterEach, describe, expect, it, vi } from "vitest"
import {
  applyTheme,
  getSystemTheme,
  nextThemeChoice,
  readStoredTheme,
  resolveTheme,
  subscribeToSystemTheme,
  THEME_STORAGE_KEY,
  writeStoredTheme,
} from "../theme"

function mockMatchMedia(matches: boolean) {
  let changeListener: ((event: MediaQueryListEvent) => void) | null = null
  const query = {
    matches,
    media: "(prefers-color-scheme: dark)",
    addEventListener: vi.fn((_event: string, listener: (event: MediaQueryListEvent) => void) => {
      changeListener = listener
    }),
    removeEventListener: vi.fn(),
  }
  vi.stubGlobal("matchMedia", vi.fn(() => query))
  return {
    query,
    emit(nextMatches: boolean) {
      changeListener?.({ matches: nextMatches } as MediaQueryListEvent)
    },
  }
}

describe("theme utilities", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    window.localStorage.clear()
    document.documentElement.removeAttribute("data-theme")
    document.documentElement.removeAttribute("data-theme-mode")
    document.documentElement.className = ""
    document.documentElement.style.colorScheme = ""
  })

  it("reads and writes valid theme choices", () => {
    writeStoredTheme("dark")
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark")
    expect(readStoredTheme()).toBe("dark")
  })

  it("ignores invalid stored values", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "purple")
    expect(readStoredTheme()).toBeNull()
  })

  it("does not throw when storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked")
    })
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked")
    })

    expect(readStoredTheme()).toBeNull()
    expect(() => writeStoredTheme("dark")).not.toThrow()
  })

  it("resolves system preference through prefers-color-scheme", () => {
    mockMatchMedia(true)
    expect(getSystemTheme()).toBe("dark")
    expect(resolveTheme("system")).toBe("dark")
    expect(resolveTheme("light")).toBe("light")
  })

  it("applies data-theme and dark class to the document", () => {
    mockMatchMedia(true)
    applyTheme("dark")
    expect(document.documentElement.dataset.theme).toBe("dark")
    expect(document.documentElement.dataset.themeMode).toBe("dark")
    expect(document.documentElement.classList.contains("dark")).toBe(true)

    applyTheme("light")
    expect(document.documentElement.dataset.theme).toBe("light")
    expect(document.documentElement.classList.contains("dark")).toBe(false)
    expect(document.documentElement.classList.contains("light")).toBe(true)
  })

  it("cycles light, dark and system choices", () => {
    expect(nextThemeChoice("light")).toBe("dark")
    expect(nextThemeChoice("dark")).toBe("system")
    expect(nextThemeChoice("system")).toBe("light")
  })

  it("subscribes to system preference changes and unsubscribes", () => {
    const media = mockMatchMedia(false)
    const listener = vi.fn()
    const unsubscribe = subscribeToSystemTheme(listener)

    media.emit(true)
    expect(listener).toHaveBeenCalledWith("dark")

    unsubscribe()
    expect(media.query.removeEventListener).toHaveBeenCalled()
  })
})

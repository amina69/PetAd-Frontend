export type Theme = "light" | "dark" | "system"
export type ResolvedTheme = "light" | "dark"

export const THEME_STORAGE_KEY = "petad-ui-theme"
export const DEFAULT_THEME: Theme = "system"
export const DARK_MODE_QUERY = "(prefers-color-scheme: dark)"

const THEME_CHOICES: readonly Theme[] = ["light", "dark", "system"]

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (THEME_CHOICES as readonly string[]).includes(value)
}

export function normalizeTheme(value: unknown): Theme | null {
  return isTheme(value) ? value : null
}

export function readStoredTheme(storageKey = THEME_STORAGE_KEY): Theme | null {
  try {
    return normalizeTheme(window.localStorage.getItem(storageKey))
  } catch {
    // Storage can be blocked (private mode, disabled cookies); fall back to default.
    return null
  }
}

export function writeStoredTheme(theme: Theme, storageKey = THEME_STORAGE_KEY): void {
  try {
    window.localStorage.setItem(storageKey, theme)
  } catch {
    // Ignore storage failures so theme switching still works for this session.
  }
}

export function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light"
  }

  return window.matchMedia(DARK_MODE_QUERY).matches ? "dark" : "light"
}

export function resolveTheme(theme: Theme): ResolvedTheme {
  return theme === "system" ? getSystemTheme() : theme
}

export function applyTheme(theme: Theme, doc: Document = document): ResolvedTheme {
  const resolved = resolveTheme(theme)
  const root = doc.documentElement

  root.dataset.theme = resolved
  root.dataset.themeMode = theme
  root.classList.toggle("dark", resolved === "dark")
  root.classList.toggle("light", resolved === "light")
  root.style.colorScheme = resolved

  return resolved
}

export function nextThemeChoice(theme: Theme): Theme {
  const index = THEME_CHOICES.indexOf(theme)
  return THEME_CHOICES[(index + 1) % THEME_CHOICES.length]
}

export function subscribeToSystemTheme(listener: (theme: ResolvedTheme) => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {}
  }

  const query = window.matchMedia(DARK_MODE_QUERY)
  const handleChange = (event: MediaQueryListEvent) => {
    listener(event.matches ? "dark" : "light")
  }

  query.addEventListener("change", handleChange)
  return () => query.removeEventListener("change", handleChange)
}

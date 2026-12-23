import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import {
  applyTheme,
  DEFAULT_THEME,
  normalizeTheme,
  readStoredTheme,
  resolveTheme,
  subscribeToSystemTheme,
  THEME_STORAGE_KEY,
  writeStoredTheme,
  type ResolvedTheme,
  type Theme,
} from "../lib/theme"

export type { Theme }

type ThemeProviderProps = {
  children: ReactNode
  defaultTheme?: Theme
  storageKey?: string
}

type ThemeProviderState = {
  theme: Theme
  resolvedTheme: ResolvedTheme
  setTheme: (theme: Theme) => void
}

const initialState: ThemeProviderState = {
  theme: DEFAULT_THEME,
  resolvedTheme: "light",
  setTheme: () => null,
}

const ThemeProviderContext = createContext<ThemeProviderState>(initialState)

function getInitialTheme(defaultTheme: Theme, storageKey: string): Theme {
  return readStoredTheme(storageKey) ?? normalizeTheme(defaultTheme) ?? DEFAULT_THEME
}

export function ThemeProvider({
  children,
  defaultTheme = DEFAULT_THEME,
  storageKey = THEME_STORAGE_KEY,
  ...props
}: ThemeProviderProps) {
  const [state, setState] = useState<{ theme: Theme; resolvedTheme: ResolvedTheme }>(
    () => {
      const theme = getInitialTheme(defaultTheme, storageKey)
      return { theme, resolvedTheme: resolveTheme(theme) }
    },
  )

  useEffect(() => {
    const resolved = applyTheme(state.theme)
    setState((prev) =>
      prev.resolvedTheme === resolved ? prev : { ...prev, resolvedTheme: resolved },
    )

    if (state.theme !== "system") return

    return subscribeToSystemTheme(() => {
      const systemResolved = applyTheme("system")
      setState((prev) =>
        prev.resolvedTheme === systemResolved
          ? prev
          : { ...prev, resolvedTheme: systemResolved },
      )
    })
  }, [state.theme])

  const value: ThemeProviderState = {
    theme: state.theme,
    resolvedTheme: state.resolvedTheme,
    setTheme: (nextTheme: Theme) => {
      const normalized = normalizeTheme(nextTheme) ?? DEFAULT_THEME
      writeStoredTheme(normalized, storageKey)
      const resolvedTheme = resolveTheme(normalized)
      setState({ theme: normalized, resolvedTheme })
    },
  }

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  )
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext)

  if (context === undefined)
    throw new Error("useTheme must be used within a ThemeProvider")

  return context
}

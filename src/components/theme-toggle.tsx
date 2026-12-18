import { Monitor, Moon, Sun } from "lucide-react"
import { useTheme } from "./theme-provider"
import { nextThemeChoice } from "../lib/theme"

const labels = {
  light: "Light",
  dark: "Dark",
  system: "System",
} as const

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const nextTheme = nextThemeChoice(theme)
  const Icon = theme === "dark" ? Moon : theme === "system" ? Monitor : Sun

  return (
    <button
      type="button"
      onClick={() => setTheme(nextTheme)}
      aria-label={`Theme: ${labels[theme]}. Switch to ${labels[nextTheme]}.`}
      title={`Theme: ${labels[theme]} (switch to ${labels[nextTheme]})`}
      className="relative p-2.5 bg-gray-50 dark:bg-gray-800 rounded-full text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E84D2A]"
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  )
}

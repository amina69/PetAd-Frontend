import { z } from 'zod'
import { en } from 'zod/locales'
import { activeLocale, localise } from './i18n'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './lib/query-client'
import { ToastProvider } from './components/toast/ToastProvider'
import { ThemeProvider } from './components/theme-provider'
import { LanguageProvider } from './i18n'
import { NotificationSocketProvider } from './context/NotificationSocketContext'
import { initAnalytics } from './lib/analytics'
import './index.css'
import App from './App.tsx'
import { loadEnv } from './lib/env'
import { FeatureFlagProvider } from './components/FeatureFlagProvider'
import { useFlag } from './hooks/useFlag'
import './i18n'
import { MaintenanceRedirect } from './components/MaintenanceRedirect'
import { NetworkStatusBanner } from './components/NetworkStatusBanner'
import { logger } from './lib/logger'

loadEnv()

document.documentElement.lang = activeLocale
if (activeLocale === 'en-XA') {
  const englishError = en().localeError
  z.config({
    customError: (issue) => {
      const result = englishError(issue)
      const message = typeof result === 'string' ? result : result?.message
      return message ? localise(message) : undefined
    },
  })
}

const STALE_SW_RELOAD_KEY = 'petad:stale-sw-reload'

async function cleanupServiceWorkers() {
  if (!('serviceWorker' in navigator)) {
    return false
  }

  const registrations = await navigator.serviceWorker.getRegistrations()
  let removedStaleWorker = false

  for (const registration of registrations) {
    const scriptUrl =
      registration.active?.scriptURL ??
      registration.waiting?.scriptURL ??
      registration.installing?.scriptURL

    if (!scriptUrl) {
      continue
    }

    // MSW only ever runs in dev with VITE_MSW=true, so any mockServiceWorker.js
    // registration we encounter here (e.g. left behind by an earlier dev visit)
    // is stale in this build and must be removed, not kept.
    const isMswWorker = scriptUrl.endsWith('/mockServiceWorker.js')
    const isPetAdWorker = scriptUrl.endsWith('/sw.js')

    if (isMswWorker || (!import.meta.env.DEV && !isPetAdWorker)) {
      await registration.unregister()
      removedStaleWorker = true
    }
  }

  if (removedStaleWorker && !sessionStorage.getItem(STALE_SW_RELOAD_KEY)) {
    sessionStorage.setItem(STALE_SW_RELOAD_KEY, 'true')
    window.location.reload()
    return true
  }

  sessionStorage.removeItem(STALE_SW_RELOAD_KEY)
  return false
}

async function bootstrap() {
  // No-op unless VITE_ENABLE_ANALYTICS === 'true'.
  initAnalytics()

  if (import.meta.env.DEV) {
    const reloadingAfterCleanup = await cleanupServiceWorkers()

    if (reloadingAfterCleanup) {
      return
    }

    if (import.meta.env.VITE_MSW === 'true') {
      // Some browsers (Firefox in particular) report no `serviceWorker.controller`
      // even while the MSW worker is active. MSW treats that combination as a
      // "first load" and calls location.reload(), producing an endless reload
      // loop. Dropping the stale registration lets MSW register cleanly instead.
      if (navigator.serviceWorker.controller == null) {
        const staleRegistrations = await navigator.serviceWorker.getRegistrations()

        if (staleRegistrations.length > 0) {
          await Promise.all(
            staleRegistrations.map((registration) => registration.unregister()),
          )
        }
      }

      const { worker } = await import('./mocks/browser')
      await worker.start({
        onUnhandledRequest: 'warn',
        serviceWorker: {
          url: '/mockServiceWorker.js',
        },
      })
    }
  } else {
    // Keep the application worker registered in production, but remove stale
    // development workers before registering the current worker.
    void cleanupServiceWorkers()
      .then((reloadingAfterCleanup) => {
        if (!reloadingAfterCleanup && 'serviceWorker' in navigator) {
          void navigator.serviceWorker
            .register('/sw.js')
            .catch((error: unknown) => logger.error('Failed to register app service worker', error))
        }
      })
      .catch((error: unknown) => logger.error('Failed to clean up service workers', error))
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <ThemeProvider defaultTheme="system" storageKey="petad-ui-theme">
            <ToastProvider>
              {/* Navbar's NotificationCentreDropdown consumes this context. */}
              <NotificationSocketProvider>
                <BrowserRouter> {/* 2. Wrap your App */}
                  <App />
                </BrowserRouter>
              </NotificationSocketProvider>
            </ToastProvider>
          </ThemeProvider>
        </LanguageProvider>
      </QueryClientProvider>
    </StrictMode>,
  )
}

function Application() {
  const pushNotificationsEnabled = useFlag("pushNotifications")

  return (
    <ThemeProvider defaultTheme="system" storageKey="petad-ui-theme">
      <ToastProvider>
        {/* Navbar's NotificationCentreDropdown consumes this context. */}
        <NotificationSocketProvider enabled={pushNotificationsEnabled}>
          <BrowserRouter>
            <NetworkStatusBanner />
            <MaintenanceRedirect />
            <App />
          </BrowserRouter>
        </NotificationSocketProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}

bootstrap()

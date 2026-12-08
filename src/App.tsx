import { useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { DefaultsPage } from '@/pages/DefaultsPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { SubscriptionPage } from '@/pages/SubscriptionPage'
import { getInitialRoute, subscribeRoute, type AdminRoute } from '@/lib/router'

type ThemeMode = 'light' | 'dark'

function readTheme(): ThemeMode {
  const stored = localStorage.getItem('theme')
  if (stored === 'dark' || stored === 'light') return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(mode: ThemeMode) {
  document.documentElement.classList.toggle('dark', mode === 'dark')
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

export default function App() {
  const [route, setRoute] = useState<AdminRoute>(getInitialRoute)
  const [theme, setTheme] = useState<ThemeMode>(readTheme)

  useEffect(() => subscribeRoute(setRoute), [])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  function handleThemeChange(mode: ThemeMode) {
    localStorage.setItem('theme', mode)
    setTheme(mode)
  }

  function renderPage() {
    switch (route.page) {
      case 'subscription':
        return <SubscriptionPage />
      case 'defaults':
        return <DefaultsPage />
      case 'settings':
        return <SettingsPage />
      default:
        return <SubscriptionPage />
    }
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AdminLayout route={route} theme={theme} onThemeChange={handleThemeChange}>
        {renderPage()}
      </AdminLayout>
    </QueryClientProvider>
  )
}

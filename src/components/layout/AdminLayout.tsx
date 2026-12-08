import { FileSliders, Moon, Plus, Rss, Server, Settings, Sun, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { BackendManager } from '@/components/BackendManager'
import { cn } from '@/lib/utils'
import { navigateRoute, type AdminPage, type AdminRoute } from '@/lib/router'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { getActiveBackend, subscribeBackendChange } from '@/lib/backends'

interface NavItem {
  page: AdminPage
  label: string
  icon: LucideIcon
}

const NAV_ITEMS: NavItem[] = [
  { page: 'subscription', label: '订阅', icon: Rss },
  { page: 'defaults', label: '缺省配置', icon: FileSliders },
  { page: 'settings', label: '设置', icon: Settings },
]

export type ThemeMode = 'light' | 'dark'

interface AdminLayoutProps {
  route: AdminRoute
  children: ReactNode
  theme: ThemeMode
  onThemeChange: (mode: ThemeMode) => void
}

export function AdminLayout({ route, children, theme, onThemeChange }: AdminLayoutProps) {
  const [backendDialogOpen, setBackendDialogOpen] = useState(false)
  const [autoOpenAdd, setAutoOpenAdd] = useState(false)
  const [hasBackend, setHasBackend] = useState(() => !!getActiveBackend())

  useEffect(() => subscribeBackendChange(() => setHasBackend(!!getActiveBackend())), [])

  useEffect(() => {
    if (!backendDialogOpen) {
      setHasBackend(!!getActiveBackend())
    }
  }, [backendDialogOpen])

  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  function renderNavItem(item: NavItem, compact: boolean) {
    const Icon = item.icon
    const active = route.page === item.page
    return (
      <button
        key={item.page}
        type="button"
        onClick={() => navigateRoute({ page: item.page })}
        className={cn(
          'flex items-center transition-colors',
          compact
            ? 'h-14 flex-col justify-center gap-1.5 px-2 text-[11px] leading-none'
            : 'h-14 gap-1.5 px-3 text-sm',
          active
            ? 'font-semibold text-foreground'
            : 'font-medium text-muted-foreground hover:text-foreground',
        )}
      >
        <Icon className={compact ? 'h-5 w-5' : 'h-4 w-4'} />
        {item.label}
      </button>
    )
  }

  return (
    <div>
      <header className="sticky top-0 z-10 border-b bg-card">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-1 px-4">
          <span className="mr-3 text-base font-semibold tracking-tight text-foreground">Subconverter X</span>
          <nav className="hidden items-center sm:flex">
            {NAV_ITEMS.map((item) => renderNavItem(item, false))}
          </nav>
          <button
            type="button"
            title={nextTheme === 'dark' ? '切换为暗色' : '切换为亮色'}
            aria-label={nextTheme === 'dark' ? '切换为暗色' : '切换为亮色'}
            onClick={() => onThemeChange(nextTheme)}
            className="ml-auto flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t bg-card pb-[env(safe-area-inset-bottom)] sm:hidden">
        <div className="grid grid-cols-3">
          {NAV_ITEMS.map((item) => renderNavItem(item, true))}
        </div>
      </nav>

      <Dialog
        open={backendDialogOpen}
        onOpenChange={(open) => {
          setBackendDialogOpen(open)
          if (!open) setAutoOpenAdd(false)
        }}
      >
        <DialogContent className="max-w-lg w-[95vw]">
          <DialogHeader>
            <DialogTitle>后端管理</DialogTitle>
            <DialogDescription>添加、切换、删除后端服务地址</DialogDescription>
          </DialogHeader>
          <BackendManager autoOpenAdd={autoOpenAdd} onConfiguredChange={setHasBackend} />
        </DialogContent>
      </Dialog>

      <main className="mx-auto w-full max-w-5xl px-4 py-4 pb-[calc(3.5rem+env(safe-area-inset-bottom)+1.5rem)] sm:p-5">
        {hasBackend ? (
          children
        ) : (
          <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 py-16 text-center">
            <Server className="h-12 w-12 text-muted-foreground" />
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">尚未配置后端</h2>
              <p className="text-sm text-muted-foreground">请先添加一个后端服务地址才能使用</p>
            </div>
            <Button onClick={() => { setAutoOpenAdd(true); setBackendDialogOpen(true) }} className="gap-1.5">
              <Plus className="h-4 w-4" />
              添加后端
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}

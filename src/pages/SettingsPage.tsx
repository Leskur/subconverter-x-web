import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Clock, Server } from 'lucide-react'
import { toast } from 'sonner'
import { BackendManager } from '@/components/BackendManager'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getSubscriptionConfig, saveSubscriptionConfig, type SubscriptionConfig, type UpdateIntervalMode } from '@/lib/api'
import { getApiBase, subscribeBackendChange } from '@/lib/backends'

export function SettingsPage() {
  const queryClient = useQueryClient()
  const [backendKey, setBackendKey] = useState(() => getApiBase())
  const [savingInterval, setSavingInterval] = useState(false)

  useEffect(() => subscribeBackendChange(() => setBackendKey(getApiBase())), [])

  const queryKey = ['subscription-config', backendKey] as const
  const { data, isFetching, isError } = useQuery({
    queryKey,
    queryFn: getSubscriptionConfig,
    enabled: !!backendKey,
    staleTime: 0,
  })

  const selectValue = !data ? '' : data.updateInterval === 'auto' ? '43200' : String(data.updateInterval)

  async function handleIntervalSave(value: UpdateIntervalMode) {
    const previous = queryClient.getQueryData<SubscriptionConfig>(queryKey)
    queryClient.setQueryData<SubscriptionConfig>(queryKey, { updateInterval: value })
    setSavingInterval(true)
    try {
      await saveSubscriptionConfig(value)
      toast.success('订阅设置已保存')
    } catch (error) {
      queryClient.setQueryData(queryKey, previous)
      toast.error(error instanceof Error ? error.message : '保存失败')
    } finally {
      setSavingInterval(false)
    }
  }

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Server className="h-4 w-4" />
            后端管理
          </CardTitle>
          <CardDescription className="text-xs">添加、切换、删除后端服务地址</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 p-4 pt-0 sm:p-5 sm:pt-0">
          <BackendManager />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-4 w-4" />
            订阅设置
          </CardTitle>
          <CardDescription className="text-xs">客户端自动更新订阅的间隔时间，对所有订阅生效</CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
          <div className="space-y-2">
            <Label className="text-xs">自动更新间隔</Label>
            <Select
              value={selectValue || undefined}
              disabled={savingInterval || isFetching || !data}
              onValueChange={(v) => handleIntervalSave(Number(v))}
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder={isError ? '加载失败' : '加载中'} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="900">15 分钟</SelectItem>
                <SelectItem value="1800">30 分钟</SelectItem>
                <SelectItem value="3600">1 小时</SelectItem>
                <SelectItem value="21600">6 小时</SelectItem>
                <SelectItem value="43200">12 小时</SelectItem>
                <SelectItem value="86400">24 小时</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              对 Clash、Surfboard、Loon 生效，QuanX 由客户端自行管理
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

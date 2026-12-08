import { useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { FileText, Loader2, RotateCcw, Save } from 'lucide-react'
import { toast } from 'sonner'
import { RuleEditor, parseRules, stringifyRules, type Rule } from '@/components/RuleEditor'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getApiBase, subscribeBackendChange } from '@/lib/backends'
import {
  getOutputSettings,
  getOutputSettingsDefault,
  getRules,
  getRulesDefault,
  saveOutputSettings,
  saveRules,
  type OutputSettings,
  type RulesConfig,
} from '@/lib/api'

const EMPTY_OUTPUT: OutputSettings = {
  urlTestUrl: '',
  urlTestInterval: 300,
  skipProxy: '',
  dnsServer: '',
}

export function DefaultsPage() {
  const queryClient = useQueryClient()
  const [backendKey, setBackendKey] = useState(() => getApiBase())

  const cached = queryClient.getQueryData<{
    config: RulesConfig
    output: OutputSettings
  }>(['defaults', backendKey])
  const cachedParsed = cached ? parseRules((cached.config.rules ?? []).join('\n')) : []

  const [rules, setRules] = useState<Rule[]>(cachedParsed)
  const [savedRules, setSavedRules] = useState<Rule[]>(cachedParsed)
  const [outputDraft, setOutputDraft] = useState<OutputSettings>(cached?.output ?? EMPTY_OUTPUT)
  const [outputSaved, setOutputSaved] = useState<OutputSettings>(cached?.output ?? EMPTY_OUTPUT)
  const [saving, setSaving] = useState(false)

  useEffect(() => subscribeBackendChange(() => setBackendKey(getApiBase())), [])

  const { data, isLoading } = useQuery({
    queryKey: ['defaults', backendKey],
    queryFn: async () => {
      const [config, output] = await Promise.all([getRules(), getOutputSettings()])
      return { config, output }
    },
    enabled: !!backendKey,
    staleTime: 0,
  })

  useEffect(() => {
    if (!data) return
    const parsed = parseRules((data.config.rules ?? []).join('\n'))
    setRules(parsed)
    setSavedRules(parsed)
    setOutputDraft(data.output)
    setOutputSaved(data.output)
  }, [data])

  const rulesDirty = useMemo(() => {
    if (rules.length !== savedRules.length) return true
    return stringifyRules(rules) !== stringifyRules(savedRules)
  }, [rules, savedRules])

  const outputDirty =
    outputDraft.urlTestUrl !== outputSaved.urlTestUrl ||
    outputDraft.urlTestInterval !== outputSaved.urlTestInterval ||
    outputDraft.dnsServer !== outputSaved.dnsServer

  const isDirty = rulesDirty || outputDirty
  const ruleLineCount = useMemo(() => rules.length, [rules])

  function patchOutput<K extends keyof OutputSettings>(key: K, value: OutputSettings[K]) {
    setOutputDraft((prev) => ({ ...prev, [key]: value }))
  }

  function handleRevert() {
    setRules(savedRules)
    setOutputDraft(outputSaved)
  }

  async function handleSave() {
    setSaving(true)
    try {
      const tasks: Promise<unknown>[] = []
      if (rulesDirty) {
        tasks.push(saveRules({
          rules: stringifyRules(rules).split('\n').filter(Boolean),
        }))
      }
      if (outputDirty) {
        tasks.push(saveOutputSettings({
          dnsServer: outputDraft.dnsServer,
          urlTestUrl: outputDraft.urlTestUrl,
          urlTestInterval: outputDraft.urlTestInterval,
        }))
      }
      const results = await Promise.all(tasks)
      if (rulesDirty) {
        setSavedRules(rules)
      }
      if (outputDirty) {
        const saved = results[rulesDirty ? 1 : 0] as OutputSettings
        setOutputDraft(saved)
        setOutputSaved(saved)
      }
      toast.success('缺省配置已保存')
      queryClient.invalidateQueries({ queryKey: ['defaults', backendKey] })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  async function handleResetToDefault() {
    try {
      const [config, output] = await Promise.all([getRulesDefault(), getOutputSettingsDefault()])
      setRules(parseRules((config.rules ?? []).join('\n')))
      setOutputDraft(output)
      toast.success('已恢复默认值，记得保存')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '恢复失败')
    }
  }

  return (
    <div className="space-y-4">
      {isLoading && !cached && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}
      {(!isLoading || cached) && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold">缺省配置</h1>
                {isDirty && (
                  <Badge variant="outline" className="text-xs text-amber-600 border-amber-400">未保存</Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                订阅只有节点、没有自带分组和规则时使用。完整机场配置不会套用。合成时固定 PROXY（手动选择）和 AUTO（测速）。
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" disabled={!isDirty} onClick={handleRevert}>
                <RotateCcw className="h-4 w-4" />
                还原
              </Button>
              <Button variant="outline" size="sm" onClick={handleResetToDefault}>
                <FileText className="h-4 w-4" />
                恢复默认
              </Button>
              <Button
                size="sm"
                variant={isDirty ? 'default' : 'outline'}
                onClick={() => handleSave()}
                disabled={saving || !isDirty}
              >
                {saving ? <Loader2 className="animate-spin h-4 w-4" /> : <Save className="h-4 w-4" />}
                保存
              </Button>
            </div>
          </div>

          <Card>
            <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
              <CardTitle className="text-base">DNS 与测试</CardTitle>
              <CardDescription className="text-xs">写入合成配置的 DNS 和 AUTO 组</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 p-4 pt-0 sm:p-5 sm:pt-0">
              <div className="space-y-2">
                <Label className="text-xs">DNS 服务器</Label>
                <Input
                  className="h-9 text-sm"
                  value={outputDraft.dnsServer}
                  onChange={(e) => patchOutput('dnsServer', e.target.value)}
                  placeholder="223.5.5.5, 119.29.29.29"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">测试地址</Label>
                <Input
                  className="h-9 text-sm"
                  value={outputDraft.urlTestUrl}
                  onChange={(e) => patchOutput('urlTestUrl', e.target.value)}
                  placeholder="http://www.gstatic.com/generate_204"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
              <div className="flex items-center gap-2">
                <CardTitle className="text-base">规则</CardTitle>
                <Badge variant="secondary" className="text-xs">{ruleLineCount} 条</Badge>
              </div>
              <CardDescription className="text-xs">
                可选 DIRECT、REJECT、PROXY。MATCH 始终在末尾
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
              <RuleEditor rules={rules} onChange={setRules} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}

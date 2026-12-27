import type { TranslateNS } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import { ComposerSettingsCard } from './composer/ComposerSettingsCard.tsx'
import { NS } from './locales.ts'

const SECTION_CSS = `
.die-settings-section{box-sizing:border-box;width:100%;max-width:960px;margin:0 auto;padding:20px 24px 32px;display:flex;flex-direction:column;gap:16px;color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family)}
`

/**
 * 独立设置分区：仅承载「输入框增强」卡片（智能输入预测、预测调用模型、历史召回范围）。
 * 当 Host 报告插件未启用时，ComposerSettingsCard 返回 null，整个分区不渲染任何控件。
 */
export function InputEnhanceSettingsSection(props: { t: TranslateNS<typeof NS>; close?: () => void }) {
  const { t } = props
  return (
    <section className="die-settings-section" aria-label={t('settings.nav')}>
      <style>{SECTION_CSS}</style>
      <ComposerSettingsCard t={t} />
    </section>
  )
}

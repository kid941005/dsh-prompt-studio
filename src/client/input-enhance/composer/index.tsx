import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import { useSyncExternalStore } from 'react'
import { INPUT_ENHANCE_API_ENDPOINTS } from '../../../composer/business-api.ts'
import { NS } from '../locales.ts'
import { ComposerPredictionOverlay } from './ComposerPredictionOverlay.tsx'
import { initializeComposerWidth, observeHeroWidthHandles } from './composer-width.ts'
import { COMPOSER_ENHANCE_STYLE } from './composer-style.ts'
import { registerInputHistory } from './InputHistoryDock.tsx'
import {
  getPredictionSettingsState,
  observePredictionSettings,
  setHostPredictionAllowed,
  setSubPluginEnabled,
  subscribePredictionSettings,
} from './prediction-state.ts'

/** 预测 Overlay 在宿主 conversation.input.overlay 插槽中的注册 id（本插件独占）。 */
export const PREDICTION_SLOT_ID = 'dsh-input-enhance-prediction'
/** 预测 Overlay 的插槽排序，保持在宿主默认内容之后。 */
export const PREDICTION_SLOT_ORDER = 50
/** 本插件注入的新建页布局/宽度映射样式节点 id。 */
export const COMPOSER_ENHANCEMENT_STYLE_ID = 'dsh-input-enhance-composer-style'

/** 注入输入框增强样式；只清理自己创建的节点，不误删同 id 的既有节点。 */
export function installComposerStyles(doc: Document = document): () => void {
  if (doc.getElementById(COMPOSER_ENHANCEMENT_STYLE_ID) !== null) return () => {}
  const style = doc.createElement('style')
  style.id = COMPOSER_ENHANCEMENT_STYLE_ID
  style.textContent = COMPOSER_ENHANCE_STYLE
  ;(doc.head ?? doc.documentElement).appendChild(style)
  return () => { if (style.parentNode !== null) style.remove() }
}

function browserStorage(): Storage | undefined {
  try { return window.localStorage }
  catch { return undefined }
}

/** 探测 Host 侧 dsh-input-enhance 是否处于激活状态（遵循 fail-closed 契约）。 */
export async function checkComposerEnabled(): Promise<boolean> {
  const status = await fetchComposerStatus()
  return status.enabled
}

/**
 * 读取 Host 状态：插件是否启用，以及站点级是否允许预测。
 * 网络/解析失败一律返回“全部关闭”，避免在宿主不可达时仍然悄悄花 token。
 *
 * `explicitlyDisabled` 区分两种关闭：宿主明确回答 `{ enabled: false }`（插件被停用）
 * 与端点不存在/不可达（404、网关未就绪）。前者不再重试，后者允许冷启有界退避。
 */
export async function fetchComposerStatus(): Promise<{ enabled: boolean; prediction: boolean; explicitlyDisabled: boolean; conflictWith?: string }> {
  try {
    const response = await fetch(INPUT_ENHANCE_API_ENDPOINTS.composer, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
    if (!response.ok) return { enabled: false, prediction: false, explicitlyDisabled: false }
    const data = await response.json()
    const enabled = data?.enabled === true
    const conflictWith = typeof data?.conflictWith === 'string' && data.conflictWith.trim() !== ''
      ? data.conflictWith.trim()
      : undefined
    // prediction 代表站点级配置允许与否（cordis.patch.yml 的 config.prediction），与插件 enabled 解耦
    return {
      enabled,
      prediction: data?.prediction !== false,
      explicitlyDisabled: data?.enabled === false,
      ...(conflictWith !== undefined ? { conflictWith } : {}),
    }
  } catch {
    return { enabled: false, prediction: false, explicitlyDisabled: false }
  }
}

/**
 * 启动并管理输入框增强能力：
 * 1. 输入框宽度初始化与首页宽度拖拽手柄
 * 2. 终端风格输入历史记录与召回 (↑/↓，可切换会话级 / 工作区级范围)
 * 3. 智能输入预测与行内续写（挂载于 conversation.input.overlay 插槽，受设置开关与 Host 站点级配置共同约束）
 *
 * 当 Host 报告插件关闭时，所有增强功能彻底注销并恢复 DSH 官方原生输入区。
 */
export function observeComposerEnhancements(ctx: Context): () => void {
  let disposed = false
  let cleanActive: (() => void) | undefined
  let registerPrediction: (() => () => void) | undefined
  let unregisterPrediction: (() => void) | undefined

  const syncPredictionSlot = (allowed: boolean): void => {
    if (!allowed) {
      unregisterPrediction?.()
      unregisterPrediction = undefined
      return
    }
    if (!unregisterPrediction && registerPrediction) {
      unregisterPrediction = registerPrediction()
    }
  }

  const activate = (): (() => void) => {
    const cleaners: (() => void)[] = []
    const t = ctx.locale.bind(NS)

    // 0. 新建页布局与私有宽度变量 → 宿主变量的映射样式
    cleaners.push(installComposerStyles(document))

    // 1. 初始化最适输入框宽度（首次使用默认最窄宽度，已有有效偏好不重置）
    const storage = browserStorage()
    if (storage) initializeComposerWidth(storage)

    // 2. 首页宽度拖拽手柄
    cleaners.push(observeHeroWidthHandles(t('home.resizeInput')))

    // 3. 终端风格输入历史 (↑/↓)；registerInputHistory 内部管理 conversation.input.dock 插槽
    cleaners.push(registerInputHistory(ctx))

    // 4. 智能输入预测与行内续写 (挂载于 conversation.input.overlay 插槽)
    // `enabled` 由设置页开关与 Host 站点级配置共同决定；当站点级关闭或检测到竞争插件避让时，
    // 同步注销该插槽避免与外部预测插件在同一槽位发生渲染与 Tab 按键竞争。
    function PredictionSlot(props: PropsRuntime<'conversation.input.overlay'>) {
      const prediction = useSyncExternalStore(subscribePredictionSettings, getPredictionSettingsState, getPredictionSettingsState)
      if (!prediction.hostAllowed) return null
      return (
        <ComposerPredictionOverlay
          {...props}
          enabled={prediction.enabled}
          mode={prediction.mode}
          nextEnabled={prediction.nextEnabled}
          continueEnabled={prediction.continueEnabled}
          ctx={ctx}
          t={t}
        />
      )
    }
    registerPrediction = () => ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
      name: 'conversation.input.overlay',
      id: PREDICTION_SLOT_ID,
      order: PREDICTION_SLOT_ORDER,
      locale: NS,
    }, PredictionSlot))
    unregisterPrediction = registerPrediction()
    cleaners.push(() => {
      unregisterPrediction?.()
      unregisterPrediction = undefined
      registerPrediction = undefined
    })
    cleaners.push(observePredictionSettings())

    return () => {
      for (const clean of cleaners.reverse()) {
        try { clean() } catch { /* ignore */ }
      }
      // 深度清理 DOM 中自建的原生手柄，确保彻底回退
      if (typeof document !== 'undefined') {
        document.querySelectorAll('[data-die-width-handle]').forEach(el => el.remove())
      }
    }
  }

  // 探活与自愈：
  // 1. 端点正常时只做首帧探活，绝不保留周期性 setInterval，避免无意义的常驻请求；
  // 2. 端点不存在/不可达（404、网关未就绪）时只做冷启有界退避（最多 3 次，1s/2s/3s），耗尽后彻底停止；
  // 3. 宿主明确回答 enabled: false 时立即终止，不进入任何重试；
  // 4. 运行期靠窗口获焦、设置弹层开闭按需单次补探，兼顾“重新启用后无需重启”。
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let startupRetryCount = 0
  const MAX_STARTUP_RETRIES = 3

  const clearRetry = (): void => {
    if (retryTimer !== undefined) {
      clearTimeout(retryTimer)
      retryTimer = undefined
    }
  }

  const sync = async (allowStartupRetry = false): Promise<void> => {
    if (disposed) return
    const status = await fetchComposerStatus()
    if (disposed) return
    // 同步插件启用态：未启用时设置面板整卡不渲染
    setSubPluginEnabled(status.enabled)
    // 站点级配置先行落地：用户开关只能在其为真时生效
    setHostPredictionAllowed(status.prediction, status.conflictWith)
    if (status.enabled) {
      clearRetry()
      startupRetryCount = 0
      if (!cleanActive) cleanActive = activate()
      syncPredictionSlot(status.prediction)
      return
    }

    cleanActive?.()
    cleanActive = undefined

    // 宿主明确停用：立即终止，不再产生任何请求
    if (status.explicitlyDisabled) {
      clearRetry()
      return
    }

    // 仅冷启首帧允许有界退避；运行期事件（focus / 设置开关）按需单次探活，不挂后台定时器
    if (allowStartupRetry && startupRetryCount < MAX_STARTUP_RETRIES) {
      startupRetryCount += 1
      const delay = startupRetryCount * 1000
      clearRetry()
      retryTimer = setTimeout(() => {
        retryTimer = undefined
        if (!disposed) void sync(true)
      }, delay)
      return
    }

    clearRetry()
  }

  // 首帧立即同步激活，确保宽度手柄、历史召回零延迟可用；随后用 Host 状态校准
  cleanActive = activate()
  void sync(true)

  // 1. 窗口重新获得焦点时同步
  const onFocus = () => { void sync() }
  if (typeof window !== 'undefined') {
    window.addEventListener('focus', onFocus)
  }

  // 2. 观察设置弹层的打开或关闭，第一时间响应插件启停切换
  let observer: MutationObserver | undefined
  if (typeof document !== 'undefined') {
    observer = new MutationObserver(mutations => {
      for (const mutation of mutations) {
        if (mutation.addedNodes.length > 0 || mutation.removedNodes.length > 0) {
          for (const node of [...mutation.addedNodes, ...mutation.removedNodes]) {
            if (node instanceof HTMLElement) {
              if (node.getAttribute('data-shortcut-modal') === 'settings' || node.querySelector?.('[data-shortcut-modal="settings"]')) {
                void sync()
                return
              }
            }
          }
        }
      }
    })
    observer.observe(document.body, { childList: true, subtree: true })
  }

  return () => {
    disposed = true
    if (typeof window !== 'undefined') {
      window.removeEventListener('focus', onFocus)
    }
    observer?.disconnect()
    clearRetry()
    cleanActive?.()
    cleanActive = undefined
  }
}
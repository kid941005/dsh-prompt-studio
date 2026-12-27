/**
 * Host wiring for the input-enhance features inside dsh-prompt-enhance.
 * Mounted optionally behind webServer so the rewrite command keeps working in
 * profiles without a web server.
 */
import type { Context } from '@deepseek-ai/cordis'
import type { Config } from '../config.ts'
import { INPUT_ENHANCE_API_ENDPOINTS } from './business-api.ts'
import { apply as applyPredictions } from './composer-prediction.ts'
import { collectModelCatalog } from './composer-models.ts'
import { toComposerPluginConfig, resolvePredictionDecision, type ComposerPluginConfig, type PredictionDecision } from './config.ts'

const LOG_PREFIX = '[prompt-enhance]'

type ComposerStatus = {
  enabled: boolean
  prediction: boolean
  conflictWith?: string
  error?: string
}

type WebServerLike = {
  register: (route: {
    kind: 'exact'
    path: string
    auth?: 'anonymous' | 'required' | 'deny'
    handler: (request: unknown, response: any) => unknown
  }) => () => void
}

function getWebServer(ctx: Context): WebServerLike | undefined {
  const candidate = (ctx as any).webServer ?? (ctx as any).get?.('webServer')
  if (candidate && typeof candidate.register === 'function') return candidate as WebServerLike
  return undefined
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/**
 * Register the input-enhance state/model endpoints and manage the prediction
 * engine lifecycle. A failure here is logged and contained so rewrite features
 * keep working.
 */
export function registerComposerEnhance(ctx: Context, readConfig: () => Config): void {
  try {
    ctx.inject(['webServer'], (routeCtx: Context) => {
      try {
        mountComposerEnhance(routeCtx, readConfig)
      } catch (error) {
        ctx.logger?.warn?.(`${LOG_PREFIX} 输入框增强挂载失败，已跳过：%s`, errorText(error))
      }
    })
  } catch (error) {
    ctx.logger?.warn?.(`${LOG_PREFIX} 输入框增强注入失败，已跳过：%s`, errorText(error))
  }
}

function mountComposerEnhance(ctx: Context, readConfig: () => Config): void {
  const webServer = getWebServer(ctx)
  if (!webServer) return

  const warn = (message: string, error: unknown) => {
    try {
      ctx.logger?.warn?.(`${LOG_PREFIX} ${message}：%s`, errorText(error))
    } catch {}
  }

  let disposeEngine: (() => void) | undefined
  let engineSignature: string | undefined

  const disposePredictionEngine = () => {
    const dispose = disposeEngine
    disposeEngine = undefined
    engineSignature = undefined
    if (!dispose) return
    try {
      dispose()
    } catch (error) {
      warn('注销预测引擎异常', error)
    }
  }

  const reconcile = (): ComposerStatus => {
    let config: Config
    try {
      config = readConfig()
    } catch (error) {
      warn('读取输入框增强配置失败，已关闭预测引擎', error)
      disposePredictionEngine()
      return { enabled: false, prediction: false, error: errorText(error) }
    }

    const masterEnabled = config.enabled
    const composerConfig: ComposerPluginConfig = toComposerPluginConfig(config)
    let decision: PredictionDecision = resolvePredictionDecision(composerConfig, ctx)
    const shouldRun = masterEnabled && decision.allowed

    if (shouldRun) {
      const signature = JSON.stringify(composerConfig)
      if (disposeEngine !== undefined && engineSignature !== signature) {
        disposePredictionEngine()
      }
      if (disposeEngine === undefined) {
        try {
          disposeEngine = applyPredictions(ctx, composerConfig)
          engineSignature = signature
        } catch (error) {
          disposeEngine = undefined
          engineSignature = undefined
          decision = { allowed: false, ...(decision.conflictWith !== undefined ? { conflictWith: decision.conflictWith } : {}) }
          warn('注册预测引擎失败，已降级关闭预测', error)
        }
      }
    } else {
      disposePredictionEngine()
    }

    return {
      enabled: masterEnabled,
      prediction: masterEnabled && decision.allowed && disposeEngine !== undefined,
      ...(decision.conflictWith !== undefined ? { conflictWith: decision.conflictWith } : {}),
    }
  }

  // Engine lifecycle: reconcile on mount and when the status endpoint is read.
  ctx.effect(() => {
    try {
      reconcile()
    } catch (error) {
      warn('初始化输入框增强失败', error)
    }
    return () => {
      disposePredictionEngine()
    }
  }, 'prompt-enhance: composer predictions engine')

  // Status and model-catalog endpoints.
  ctx.effect(() => {
    let disposeStatus: (() => void) | undefined
    let disposeModels: (() => void) | undefined
    try {
      disposeStatus = webServer.register({
        kind: 'exact',
        path: INPUT_ENHANCE_API_ENDPOINTS.composer,
        auth: 'anonymous',
        handler: (_request: unknown, response: any) => {
          const status = reconcile()
          response.writeHead(200, {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          })
          response.end(JSON.stringify(status))
        },
      })
      disposeModels = webServer.register({
        kind: 'exact',
        path: INPUT_ENHANCE_API_ENDPOINTS.composerModels,
        auth: 'anonymous',
        handler: async (_request: unknown, response: any) => {
          try {
            const providers = await collectModelCatalog(ctx)
            response.writeHead(200, {
              'content-type': 'application/json; charset=utf-8',
              'cache-control': 'no-store',
            })
            response.end(JSON.stringify({ ok: true, providers }))
          } catch (error) {
            response.writeHead(500, {
              'content-type': 'application/json; charset=utf-8',
              'cache-control': 'no-store',
            })
            response.end(JSON.stringify({ ok: false, error: String(error) }))
          }
        },
      })
    } catch (error) {
      warn('注册输入框增强端点失败', error)
      try { disposeStatus?.() } catch {}
      try { disposeModels?.() } catch {}
      return () => {}
    }
    return () => {
      try { disposeStatus?.() } catch {}
      try { disposeModels?.() } catch {}
    }
  }, 'prompt-enhance: composer state')
}

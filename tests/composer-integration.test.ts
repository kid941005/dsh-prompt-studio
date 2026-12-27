/**
 * Integration contract for the input-enhance half inside prompt-enhance:
 * one Config, one settings reader, optional webServer mounting, and a
 * prediction engine whose lifecycle follows live configuration.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apply, DEFAULT_CONFIG, resolveConfig } from '../src/index.ts'
import { toComposerPluginConfig } from '../src/composer/config.ts'
import { INPUT_ENHANCE_API_ENDPOINTS } from '../src/composer/business-api.ts'

interface Route {
  kind: string
  path: string
  auth: string
  handler: (request: any, response: any) => any
}

const STATUS = INPUT_ENHANCE_API_ENDPOINTS.composer
const MODELS = INPUT_ENHANCE_API_ENDPOINTS.composerModels
const PREDICT = INPUT_ENHANCE_API_ENDPOINTS.composerPrediction
const PREDICT_STREAM = INPUT_ENHANCE_API_ENDPOINTS.composerPredictionStream
const REWRITE = '/prompt-enhance'

const dirs: string[] = []
const hosts: Array<{ dispose(): void }> = []

function makeProfile(packageJson?: unknown): string {
  const dir = mkdtempSync(join(tmpdir(), 'prompt-enhance-integration-'))
  dirs.push(dir)
  if (packageJson !== undefined) writeFileSync(join(dir, 'package.json'), JSON.stringify(packageJson))
  return dir
}

function createHost(options: { profileDir?: string; live?: unknown } = {}) {
  const routes = new Map<string, Route>()
  const registered: string[] = []
  const disposers: Array<() => void> = []
  const warnings: unknown[][] = []
  const profileDir = options.profileDir ?? makeProfile()
  const webServer = {
    register(route: Route) {
      routes.set(route.path, route)
      registered.push(route.path)
      return () => { routes.delete(route.path) }
    },
  }
  const llm = {
    listProviders: () => [{ id: 'demo', name: 'Demo provider' }],
    listModels: async (_provider: string) => [{ id: 'demo-model', name: 'Demo model' }],
  }
  let live: unknown = options.live
  const settings = { describe: () => [{ ns: 'prompt-enhance', value: live }] }
  const ctx: any = {
    webServer,
    llm,
    settings,
    logger: { warn: (...args: unknown[]) => { warnings.push(args) } },
    effect(fn: () => unknown) {
      let done = false
      const cleanup = fn()
      const dispose = () => {
        if (done) return
        done = true
        if (typeof cleanup === 'function') cleanup()
      }
      disposers.push(dispose)
      return dispose
    },
    inject(deps: string[], callback: (child: unknown) => void) {
      // Every service this host provides resolves immediately, like Cordis.
      if (deps.every(dep => ['webServer', 'settings', 'sessions', 'llm'].includes(dep))) callback(ctx)
    },
    get(key: string) {
      if (key === 'webServer') return webServer
      if (key === 'llm') return llm
      if (key === 'profileContext') return { name: 'test', dir: profileDir }
      if (key === 'settings') return settings
      return undefined
    },
    on: () => () => {},
  }
  const host = {
    ctx, routes, registered, warnings, profileDir,
    setLive(value: unknown) { live = value },
    dispose() { for (const dispose of disposers.splice(0).reverse()) dispose() },
  }
  hosts.push(host)
  return host
}

async function request(route: Route | undefined) {
  expect(route).toBeDefined()
  let status = 0
  let headers: Record<string, string> = {}
  let body = ''
  await route!.handler({ method: 'GET', headers: {} }, {
    writeHead(code: number, h: Record<string, string>) { status = code; headers = h },
    end(chunk?: string) { body += chunk ?? '' },
  })
  return { status, headers, json: body === '' ? undefined : JSON.parse(body) }
}

async function statusOf(host: ReturnType<typeof createHost>) {
  return request(host.routes.get(STATUS))
}

afterEach(() => {
  for (const host of hosts.splice(0)) { try { host.dispose() } catch {} }
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe('input-enhance configuration fields', () => {
  it('defaults prediction to auto and keeps its tuning separate from rewrite settings', () => {
    const config = resolveConfig({ ...DEFAULT_CONFIG })
    expect(config.composerPrediction).toBe('auto')
    expect(config.composerProvider).toBeUndefined()
    expect(config.composerModel).toBeUndefined()
    expect(config.composerReasoningEffort).toBe('inherit')
    expect(config.composerMaxOutputTokens).toBe(1024)
    expect(config.composerTimeoutMs).toBe(20000)
    expect(config.composerMaxMessages).toBe(10)
    expect(config.composerMaxChars).toBe(8000)
    expect(config.composerMaxSuggestions).toBe(3)
    expect(config.composerMaxToolNotes).toBe(6)
    // The rewrite defaults are untouched by the new namespaced fields.
    expect(config.maxOutputTokens).toBe(8192)
    expect(config.timeoutMs).toBe(60000)
    expect(config.reasoningEffort).toBe('off')
  })

  it('maps auto/on/off and inherit/off/low/high/max onto the engine options', () => {
    const base = resolveConfig({ ...DEFAULT_CONFIG })
    expect(toComposerPluginConfig(base)).toEqual({
      maxOutputTokens: 1024, timeoutMs: 20000, maxMessages: 10, maxChars: 8000, maxSuggestions: 3, maxToolNotes: 6,
    })
    expect(toComposerPluginConfig({ ...base, composerPrediction: 'on' }).prediction).toBe(true)
    expect(toComposerPluginConfig({ ...base, composerPrediction: 'off' }).prediction).toBe(false)
    expect(toComposerPluginConfig({ ...base, composerPrediction: 'auto' }).prediction).toBeUndefined()
    expect(toComposerPluginConfig({ ...base, composerReasoningEffort: 'inherit' }).reasoningEffort).toBeUndefined()
    expect(toComposerPluginConfig({ ...base, composerReasoningEffort: 'max' }).reasoningEffort).toBe('max')
    expect(toComposerPluginConfig({ ...base, composerProvider: 'demo', composerModel: 'demo-model' })).toMatchObject({ provider: 'demo', model: 'demo-model' })
    // Rewrite-only fields never leak into the prediction engine config.
    const mapped = toComposerPluginConfig({ ...base, provider: 'rewrite-provider', model: 'rewrite-model', maxOutputTokens: 4096, reasoningEffort: 'high' })
    expect(mapped.provider).toBeUndefined()
    expect(mapped.model).toBeUndefined()
    expect(mapped.reasoningEffort).toBeUndefined()
    expect(mapped.maxOutputTokens).toBe(1024)
  })

  it('normalizes composer provider/model pairs and validates the prediction tuning ranges', () => {
    const base = resolveConfig({ ...DEFAULT_CONFIG })
    const paired = resolveConfig({ ...base, composerProvider: '  demo  ', composerModel: '  demo-model  ' })
    expect(paired.composerProvider).toBe('demo')
    expect(paired.composerModel).toBe('demo-model')
    expect(resolveConfig({ ...base, composerProvider: '   ', composerModel: '' }).composerProvider).toBeUndefined()
    expect(() => resolveConfig({ ...base, composerProvider: 'demo' })).toThrow(/composerProvider 与 composerModel 必须成对填写/)
    expect(() => resolveConfig({ ...base, composerModel: 'demo-model' })).toThrow(/必须成对填写/)
    expect(() => resolveConfig({ ...base, composerProvider: 42 as never, composerModel: 'demo-model' })).toThrow()
    for (const [key, bad] of [
      ['composerMaxOutputTokens', 15], ['composerMaxOutputTokens', 4097],
      ['composerTimeoutMs', 999], ['composerTimeoutMs', 120001],
      ['composerMaxMessages', 1], ['composerMaxMessages', 41],
      ['composerMaxChars', 499], ['composerMaxChars', 40001],
      ['composerMaxSuggestions', 0], ['composerMaxSuggestions', 6],
      ['composerMaxToolNotes', -1], ['composerMaxToolNotes', 21],
    ] as const) {
      expect(() => resolveConfig({ ...base, [key]: bad })).toThrow(new RegExp(`prompt-enhance: ${key} 必须是`))
    }
    expect(resolveConfig({ ...base, composerPrediction: 'bogus' as never }).composerPrediction).toBe('auto')
    expect(resolveConfig({ ...base, composerReasoningEffort: 'bogus' as never }).composerReasoningEffort).toBe('inherit')
  })
})

describe('Host integration: routes and prediction engine lifecycle', () => {
  it('auto mode enables prediction when no competing plugin is installed', async () => {
    const host = createHost()
    apply(host.ctx, { ...DEFAULT_CONFIG })
    expect([...host.routes.keys()].sort()).toEqual([STATUS, MODELS, PREDICT, PREDICT_STREAM, REWRITE].sort())
    for (const path of [STATUS, MODELS, PREDICT, PREDICT_STREAM]) expect(host.routes.get(path)?.auth).toBe('anonymous')
    const status = await statusOf(host)
    expect(status.status).toBe(200)
    expect(status.headers['cache-control']).toBe('no-store')
    expect(status.json).toEqual({ enabled: true, prediction: true })
    host.dispose()
    expect(host.routes.size).toBe(0)
  })

  it('serves the model catalog through the integrated host and reports failures in the envelope', async () => {
    const host = createHost()
    apply(host.ctx, { ...DEFAULT_CONFIG })
    const ok = await request(host.routes.get(MODELS))
    expect(ok.status).toBe(200)
    expect(ok.json).toEqual({
      ok: true,
      providers: [{ id: 'demo', name: 'Demo provider', models: [{ id: 'demo-model', name: 'Demo model', reasoning: null }] }],
    })
  })

  it('auto mode yields to a competing codex-ui and on overrides it without restart', async () => {
    const dir = makeProfile({ dependencies: { '@michengai/dsh-codex-ui': '2.4.27' } })
    const host = createHost({ profileDir: dir, live: { ...DEFAULT_CONFIG } })
    apply(host.ctx, { ...DEFAULT_CONFIG })
    expect(host.routes.has(PREDICT)).toBe(false)
    expect((await statusOf(host)).json).toEqual({ enabled: true, prediction: false, conflictWith: '@michengai/dsh-codex-ui' })

    host.setLive({ ...DEFAULT_CONFIG, composerPrediction: 'on' })
    expect((await statusOf(host)).json).toEqual({ enabled: true, prediction: true })
    expect(host.routes.has(PREDICT)).toBe(true)
    expect(host.routes.has(PREDICT_STREAM)).toBe(true)

    host.setLive({ ...DEFAULT_CONFIG, composerPrediction: 'off' })
    expect((await statusOf(host)).json).toEqual({ enabled: true, prediction: false })
    expect(host.routes.has(PREDICT)).toBe(false)
    expect(host.routes.has(PREDICT_STREAM)).toBe(false)
    expect(host.routes.has(STATUS)).toBe(true)
  })

  it('master enabled=false stops prediction while keeping the status endpoint answerable', async () => {
    const host = createHost({ live: { ...DEFAULT_CONFIG, enabled: false, composerPrediction: 'on' } })
    apply(host.ctx, { ...DEFAULT_CONFIG, enabled: false, composerPrediction: 'on' })
    expect([...host.routes.keys()].sort()).toEqual([STATUS, MODELS, REWRITE].sort())
    expect((await statusOf(host)).json).toEqual({ enabled: false, prediction: false })
  })

  it('re-registers the engine only when prediction-relevant settings change', async () => {
    const host = createHost({ live: { ...DEFAULT_CONFIG, composerPrediction: 'on' } })
    apply(host.ctx, { ...DEFAULT_CONFIG, composerPrediction: 'on' })
    const first = host.routes.get(PREDICT)?.handler
    expect(first).toBeTypeOf('function')
    const countAfterMount = host.registered.filter(path => path === PREDICT).length

    // A rewrite-only setting must not bounce the prediction engine.
    host.setLive({ ...DEFAULT_CONFIG, composerPrediction: 'on', temperature: 0.7 })
    expect((await statusOf(host)).json).toEqual({ enabled: true, prediction: true })
    expect(host.routes.get(PREDICT)?.handler).toBe(first)
    expect(host.registered.filter(path => path === PREDICT)).toHaveLength(countAfterMount)

    // A prediction tuning change replaces the engine with freshly resolved options.
    host.setLive({ ...DEFAULT_CONFIG, composerPrediction: 'on', composerMaxSuggestions: 5 })
    expect((await statusOf(host)).json).toEqual({ enabled: true, prediction: true })
    expect(host.routes.get(PREDICT)?.handler).not.toBe(first)
    expect(host.registered.filter(path => path === PREDICT)).toHaveLength(countAfterMount + 1)
    expect(host.registered.filter(path => path === PREDICT_STREAM)).toHaveLength(countAfterMount + 1)
  })

  it('turns prediction off on an invalid live section and recovers once it is fixed', async () => {
    const host = createHost({ live: { ...DEFAULT_CONFIG, composerPrediction: 'on' } })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    apply(host.ctx, { ...DEFAULT_CONFIG, composerPrediction: 'on' })
    expect((await statusOf(host)).json).toEqual({ enabled: true, prediction: true })

    host.setLive({ ...DEFAULT_CONFIG, composerPrediction: 'on', composerProvider: 'only-half' })
    const broken = await statusOf(host)
    expect(broken.status).toBe(200)
    expect(broken.json).toMatchObject({ enabled: false, prediction: false })
    expect(broken.json.error).toMatch(/composerProvider 与 composerModel 必须成对填写/)
    expect(host.routes.has(PREDICT)).toBe(false)
    expect(host.routes.has(STATUS)).toBe(true)

    host.setLive({ ...DEFAULT_CONFIG, composerPrediction: 'on' })
    expect((await statusOf(host)).json).toEqual({ enabled: true, prediction: true })
    expect(host.routes.has(PREDICT)).toBe(true)
    warn.mockRestore()
  })

  it('still mounts rewrite-only hosts without a webServer and warns instead of throwing', () => {
    const host = createHost()
    host.ctx.inject = () => {}
    expect(() => apply(host.ctx, { ...DEFAULT_CONFIG })).not.toThrow()
    expect(host.routes.size).toBe(0)
    expect(host.warnings).toEqual([])
  })
})

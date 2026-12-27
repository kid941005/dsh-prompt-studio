// @vitest-environment jsdom
/**
 * The input-enhance UI must ride the existing prompt-enhance client entry
 * without adding a hard dependency or disturbing the rewrite slots/shortcut.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Context as ClientContext } from '@deepseek-ai/cordis'
import { apply, inject } from '../src/client/index'
import { NS as INPUT_ENHANCE_NS } from '../src/client/input-enhance/locales'
import { COMPOSER_ENHANCEMENT_STYLE_ID } from '../src/client/input-enhance/composer/index'

interface Registration {
  name: string
  id: string
  order?: number
  locale?: string
  label?: () => string
}

const cleanups: Array<() => void> = []

// jsdom does not guarantee a Storage implementation; provide a deterministic one.
beforeEach(() => {
  const store = new Map<string, string>()
  const mockStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, String(value)) },
    removeItem: (key: string) => { store.delete(key) },
    clear: () => { store.clear() },
    key: (index: number) => [...store.keys()][index] ?? null,
    get length() { return store.size },
  }
  Object.defineProperty(window, 'localStorage', { value: mockStorage, writable: true, configurable: true })
  vi.stubGlobal('localStorage', mockStorage)
})

afterEach(() => {
  for (const cleanup of cleanups.splice(0).reverse()) { try { cleanup() } catch {} }
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.head.innerHTML = ''
  document.body.innerHTML = ''
  localStorage.clear()
})

function createClient(status: { enabled: boolean; prediction: boolean; conflictWith?: string }) {
  const registrations: Registration[] = []
  const active = new Map<string, Registration>()
  const dictionaries = new Map<string, Record<string, unknown>>()
  const disposers: Array<() => void> = []
  const locale = {
    register(ns: string, value: Record<string, unknown>) {
      dictionaries.set(ns, value)
      return () => { dictionaries.delete(ns) }
    },
    bind(ns: string) { return (key: string) => `${ns}:${key}` },
  }
  const slots = {
    inject(_name: string, factory: () => unknown) { return factory() },
    register(spec: Registration, _component: unknown) {
      registrations.push(spec)
      const key = `${spec.name}#${spec.id}`
      active.set(key, spec)
      return () => { active.delete(key) }
    },
  }
  const ctx = {
    locale, slots,
    sessions: {}, conversation: {}, inputTriggers: {},
    effect(fn: () => unknown) {
      const cleanup = fn()
      if (typeof cleanup === 'function') disposers.push(cleanup as () => void)
      return () => { if (typeof cleanup === 'function') cleanup() }
    },
    inject(deps: string[], callback: (child: unknown) => void) {
      const available = new Set(['locale', 'slots', 'sessions', 'conversation', 'inputTriggers'])
      if (deps.every(dep => available.has(dep))) callback(ctx)
    },
  } as unknown as ClientContext
  return { ctx, registrations, active, dictionaries, disposers }
}

function stubStatus(status: { enabled: boolean; prediction: boolean; conflictWith?: string }) {
  const fetchMock = vi.fn(async (_input: unknown, _init?: unknown) => ({ ok: true, json: async () => status }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('browser integration: input enhance inside prompt-enhance', () => {
  it('keeps the zero-required-services contract while the new UI rides optional injections', () => {
    expect(inject).toEqual([])
  })

  it('registers rewrite + input-enhance locales, settings section and composer slots in one apply', async () => {
    const fetchMock = stubStatus({ enabled: true, prediction: true })
    const client = createClient({ enabled: true, prediction: true })
    apply(client.ctx)
    for (const disposer of client.disposers) cleanups.push(disposer)

    // Rewrite dictionaries still register under their original namespace.
    expect(client.dictionaries.has('prompt-enhance')).toBe(true)
    expect([...client.dictionaries.keys()]).toContain(INPUT_ENHANCE_NS)
    expect(INPUT_ENHANCE_NS).toBe('dsh-input-enhance')
    const dict = client.dictionaries.get(INPUT_ENHANCE_NS)!
    expect(Object.keys(dict).sort()).toEqual(['de', 'en', 'es', 'fr', 'ja', 'pt', 'ru', 'zh'])

    // Rewrite button/undo remain untouched; input-enhance adds its own ids.
    const ids = client.registrations.map(entry => `${entry.name}#${entry.id}`)
    expect(ids).toContain('conversation.input.right#prompt-enhance')
    expect(ids).toContain('conversation.input.dock#prompt-enhance-undo')
    expect(ids).toContain('conversation.input.dock#dsh-input-enhance-history')
    expect(ids).toContain('conversation.input.dock#dsh-input-enhance-history-hint')
    expect(ids).toContain('conversation.input.overlay#dsh-input-enhance-prediction')

    const section = client.registrations.find(entry => entry.name === 'settings.section')
    expect(section).toMatchObject({ id: 'dsh-input-enhance', order: 100, locale: INPUT_ENHANCE_NS })
    expect(section?.label?.()).toBe(`${INPUT_ENHANCE_NS}:settings.nav`)

    // The composer activation is immediate and the status probe is on-demand only.
    expect(document.getElementById(COMPOSER_ENHANCEMENT_STYLE_ID)).not.toBeNull()
    expect(localStorage.getItem('dsh.conversation.contentWidth')).toBe('640')
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/dsh-input-enhance/composer')
    expect(client.active.has('conversation.input.overlay#dsh-input-enhance-prediction')).toBe(true)
  })

  it('unregisters the prediction slot when the host reports the master switch off', async () => {
    const fetchMock = stubStatus({ enabled: false, prediction: false })
    const client = createClient({ enabled: false, prediction: false })
    apply(client.ctx)
    for (const disposer of client.disposers) cleanups.push(disposer)
    await vi.waitFor(() => expect(client.active.has('conversation.input.overlay#dsh-input-enhance-prediction')).toBe(false))
    expect(fetchMock).toHaveBeenCalledTimes(1)
    // A host-side explicit disable stops retries and removes the enhancement style.
    expect(document.getElementById(COMPOSER_ENHANCEMENT_STYLE_ID)).toBeNull()
    expect(client.active.has('conversation.input.dock#dsh-input-enhance-history')).toBe(false)
    // Rewrite slots are not torn down by the input-enhance master switch.
    expect(client.active.has('conversation.input.right#prompt-enhance')).toBe(true)
    expect(client.active.has('conversation.input.dock#prompt-enhance-undo')).toBe(true)
  })

  it('keeps history and width available while yielding only prediction to a competing plugin', async () => {
    const fetchMock = stubStatus({ enabled: true, prediction: false, conflictWith: '@michengai/dsh-codex-ui' })
    const client = createClient({ enabled: true, prediction: false, conflictWith: '@michengai/dsh-codex-ui' })
    apply(client.ctx)
    for (const disposer of client.disposers) cleanups.push(disposer)
    await vi.waitFor(() => expect(client.active.has('conversation.input.overlay#dsh-input-enhance-prediction')).toBe(false))
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(document.getElementById(COMPOSER_ENHANCEMENT_STYLE_ID)).not.toBeNull()
    expect(client.active.has('conversation.input.dock#dsh-input-enhance-history')).toBe(true)
    expect(localStorage.getItem('dsh.conversation.contentWidth')).toBe('640')
  })
})

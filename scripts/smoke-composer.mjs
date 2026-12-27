// @ts-nocheck -- plain-Node smoke against generated bundles; not part of the typed source tree.
/**
 * Built-artifact smoke for the integrated composer enhancements.
 * Loads lib/index.js (host ESM) and lib/client.js (browser CJS envelope) and
 * exercises status/routes, live config teardown, and slot/style activation.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import vm from 'node:vm'
import { pathToFileURL } from 'node:url'
import { JSDOM } from 'jsdom'

const require = createRequire(import.meta.url)
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const STATUS = '/api/dsh-input-enhance/composer'
const PREDICT = '/api/dsh-input-enhance/composer/prediction'
const PREDICT_STREAM = '/api/dsh-input-enhance/composer/prediction/stream'

// ---------- Host artifact ----------
// The built artifact is loaded by URL string so tsc (checkJs) does not typecheck generated output.
const host = await import(pathToFileURL(join(process.cwd(), 'lib/index.js')).href)
assert.equal(host.name, 'prompt-enhance')
assert.deepEqual(host.inject, ['llm'])
assert.equal(typeof host.apply, 'function')

const profileDir = mkdtempSync(join(tmpdir(), 'pe-smoke-'))
writeFileSync(join(profileDir, 'package.json'), JSON.stringify({ name: 'smoke-profile' }))
const routes = new Map()
const disposers = []
let live
const webServer = { register(route) { routes.set(route.path, route); return () => routes.delete(route.path) } }
const llm = { listProviders: () => [{ id: 'demo', name: 'Demo' }], listModels: async () => [{ id: 'demo-model', name: 'Demo model' }] }
const settings = { describe: () => [{ ns: 'prompt-enhance', value: live }] }
const ctx = {
  webServer, llm, settings,
  effect(fn) { const cleanup = fn(); const dispose = () => { if (typeof cleanup === 'function') cleanup() }; disposers.push(dispose); return dispose },
  inject(deps, callback) { if (deps.every(dep => ['webServer', 'settings', 'sessions', 'llm'].includes(dep))) callback(ctx) },
  get(key) { if (key === 'webServer') return webServer; if (key === 'llm') return llm; if (key === 'settings') return settings; if (key === 'profileContext') return { name: 'smoke', dir: profileDir }; return undefined },
  on: () => () => {},
}
async function status() {
  let body = ''
  const route = routes.get(STATUS)
  assert.ok(route, 'status route registered')
  await route.handler({ method: 'GET', headers: {} }, { writeHead() {}, end(chunk) { body += chunk ?? '' } })
  return JSON.parse(body)
}
try {
  host.apply(ctx, { ...host.DEFAULT_CONFIG })
  assert.ok(routes.has('/prompt-enhance'), 'rewrite route still registered')
  assert.ok(routes.has(STATUS), 'status route registered')
  assert.ok(routes.has('/api/dsh-input-enhance/composer/models'), 'models route registered')
  assert.ok(routes.has(PREDICT) && routes.has(PREDICT_STREAM), 'prediction routes registered when enabled')
  assert.deepEqual(await status(), { enabled: true, prediction: true })
  live = { ...host.DEFAULT_CONFIG, enabled: false }
  assert.deepEqual(await status(), { enabled: false, prediction: false })
  assert.equal(routes.has(PREDICT), false)
  assert.equal(routes.has(PREDICT_STREAM), false)
  assert.ok(routes.has('/prompt-enhance') && routes.has(STATUS), 'rewrite + status survive master switch off')
  live = { ...host.DEFAULT_CONFIG, composerPrediction: 'off' }
  assert.deepEqual(await status(), { enabled: true, prediction: false })
  live = { ...host.DEFAULT_CONFIG, composerPrediction: 'on', composerMaxSuggestions: 2 }
  assert.deepEqual(await status(), { enabled: true, prediction: true })
  assert.ok(routes.has(PREDICT) && routes.has(PREDICT_STREAM))
  for (const dispose of disposers.splice(0).reverse()) dispose()
  assert.equal(routes.size, 0, 'all routes released on dispose')
  console.log('HOST_SMOKE_OK')
} finally { rmSync(profileDir, { recursive: true, force: true }) }

// ---------- Client artifact ----------
const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'http://127.0.0.1/' })
const saved = { window: globalThis.window, document: globalThis.document, MutationObserver: globalThis.MutationObserver, HTMLElement: globalThis.HTMLElement, localStorage: globalThis.localStorage, fetch: globalThis.fetch, requestAnimationFrame: globalThis.requestAnimationFrame }
globalThis.window = dom.window
globalThis.document = dom.window.document
globalThis.MutationObserver = dom.window.MutationObserver
globalThis.HTMLElement = dom.window.HTMLElement
globalThis.localStorage = dom.window.localStorage
globalThis.requestAnimationFrame = cb => setTimeout(cb, 0)
let fetchCalls = 0
globalThis.fetch = async () => { fetchCalls += 1; return { ok: true, json: async () => ({ enabled: true, prediction: true }) } }
let loaded
dom.window.__ModuleLoader__ = { load(definition) { loaded = definition } }
try {
  vm.runInThisContext(readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8'), { filename: 'lib/client.js' })
  assert.equal(loaded.id, pkg.name)
  const primitiveStub = new Proxy({}, { get: () => () => null })
  const mod = loaded.factory((id) => {
    if (id === 'react') return require('react')
    if (id === 'react/jsx-runtime') return require('react/jsx-runtime')
    if (id === 'react-dom') return require('react-dom')
    if (id === '@deepseek-ai/dsh-client-ui-primitives') return primitiveStub
    throw new Error(`unexpected external require: ${id}`)
  })
  assert.deepEqual(mod.inject, [])
  assert.equal(typeof mod.apply, 'function')
  const registrations = []
  const active = new Map()
  const cleanups = []
  const dictionaries = new Map()
  const locale = { register(ns, value) { dictionaries.set(ns, value); return () => dictionaries.delete(ns) }, bind(ns) { return key => `${ns}:${key}` } }
  const slots = {
    inject(name, factory) { return factory() },
    register(options) { const key = `${options.name}#${options.id}`; registrations.push(key); active.set(key, options); return () => active.delete(key) },
  }
  const clientCtx = {
    locale, slots, sessions: {}, conversation: {}, inputTriggers: {},
    effect(fn) { const cleanup = fn(); if (typeof cleanup === 'function') cleanups.push(cleanup); return () => { if (typeof cleanup === 'function') cleanup() } },
    inject(deps, callback) { const available = new Set(['locale', 'slots', 'sessions', 'conversation', 'inputTriggers']); if (deps.every(dep => available.has(dep))) callback(clientCtx) },
  }
  mod.apply(clientCtx)
  await new Promise(resolve => setTimeout(resolve, 60))
  assert.ok(dictionaries.has('prompt-enhance'), 'rewrite dictionary registered')
  assert.ok(dictionaries.has('dsh-input-enhance'), 'composer dictionary registered')
  assert.equal(Object.keys(dictionaries.get('dsh-input-enhance')).length, 8)
  for (const key of [
    'conversation.input.right#prompt-enhance',
    'conversation.input.dock#prompt-enhance-undo',
    'conversation.input.dock#dsh-input-enhance-history',
    'conversation.input.dock#dsh-input-enhance-history-hint',
    'conversation.input.overlay#dsh-input-enhance-prediction',
    'settings.section#dsh-input-enhance',
  ]) assert.ok(active.has(key), `slot registered: ${key}`)
  assert.ok(document.getElementById('dsh-input-enhance-composer-style'), 'composer styles injected')
  assert.equal(dom.window.localStorage.getItem('dsh.conversation.contentWidth'), '640')
  assert.equal(fetchCalls, 1, 'single status probe on activation')
  for (const cleanup of cleanups.reverse()) { try { cleanup() } catch {} }
  console.log('CLIENT_SMOKE_OK', JSON.stringify(registrations))
} finally {
  Object.assign(globalThis, saved)
  dom.window.close()
}

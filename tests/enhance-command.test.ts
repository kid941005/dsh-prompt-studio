/**
 * Tests of the /enhance slash command: the guard chain (empty / disabled /
 * over-length), the success path, and the failure mapping. The LLM round-trip
 * is stubbed at the orchestrate boundary so this file stays focused on the
 * command's own logic — previously the only user-facing surface with zero
 * coverage.
 * @module tests/enhance-command
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import type { CommandDefinition, CommandInvocation } from '@deepseek-ai/dsh-commands'
import { DEFAULT_CONFIG, type Config } from '../src/config'
import { formatFidelityFailure, registerEnhanceCommand } from '../src/enhance-command'
import { runEnhance, sessionRouteOf } from '../src/orchestrate'

vi.mock('../src/orchestrate', () => ({
  runEnhance: vi.fn(),
  sessionRouteOf: vi.fn(() => undefined),
}))

/** One command registration captured from the stub commands service. */
function captureDefinition(readConfig: () => Config = () => ({ ...DEFAULT_CONFIG })): CommandDefinition {
  let captured: CommandDefinition | undefined
  const commands = {
    register: (definition: CommandDefinition): (() => void) => {
      captured = definition
      return () => {}
    },
  }
  const ctx = {
    get: (key: string) => (key === 'commands' ? commands : undefined),
    effect: (fn: () => unknown) => fn(),
  } as unknown as Context
  registerEnhanceCommand(ctx, readConfig)
  if (captured === undefined) throw new Error('registerEnhanceCommand did not register')
  return captured
}

/** Minimal invocation shape; brand types are irrelevant to the command logic. */
function invocation(rawInput: string): CommandInvocation {
  return {
    commandId: 'cmd-1',
    agent: { session: { id: 's1' } },
    rawInput,
    attachments: [],
    signal: new AbortController().signal,
  } as unknown as CommandInvocation
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(sessionRouteOf).mockReturnValue(undefined)
})

describe('/enhance slash command', () => {
  it('silently skips when the commands service is absent', () => {
    const effect = vi.fn()
    const ctx = { get: () => undefined, effect } as unknown as Context
    expect(() => registerEnhanceCommand(ctx, () => ({ ...DEFAULT_CONFIG }))).not.toThrow()
    expect(effect).not.toHaveBeenCalled()
  })

  it('registers a command named "enhance" with recordInput disabled', () => {
    const definition = captureDefinition()
    expect(definition.name).toBe('enhance')
    expect(definition.recordInput).toBe(false)
  })

  it('rejects an empty argument with a bilingual usage hint', async () => {
    const definition = captureDefinition()
    const result = await definition.handler(invocation('   '))
    expect(result.kind).toBe('error')
    expect((result as { text: string }).text).toContain('/enhance')
    expect((result as { text: string }).text).toContain('Usage:')
    expect(runEnhance).not.toHaveBeenCalled()
  })

  it('rejects when the plugin is disabled (localized to input language)', async () => {
    const definition = captureDefinition(() => ({ ...DEFAULT_CONFIG, enabled: false }))
    const zhResult = await definition.handler(invocation('你好'))
    expect(zhResult.kind).toBe('error')
    expect((zhResult as { text: string }).text).toContain('关闭')
    const enResult = await definition.handler(invocation('hello'))
    expect(enResult.kind).toBe('error')
    expect((enResult as { text: string }).text).toContain('disabled')
    expect(runEnhance).not.toHaveBeenCalled()
  })

  it('rejects over-length input without calling the LLM (localized)', async () => {
    const definition = captureDefinition(() => ({ ...DEFAULT_CONFIG, maxInputChars: 10 }))
    const enResult = await definition.handler(invocation('x'.repeat(20)))
    expect(enResult.kind).toBe('error')
    expect((enResult as { text: string }).text).toContain('exceeding the 10-character limit')
    const zhResult = await definition.handler(invocation('字'.repeat(20)))
    expect(zhResult.kind).toBe('error')
    expect((zhResult as { text: string }).text).toContain('超过 10 个字符上限')
    expect(runEnhance).not.toHaveBeenCalled()
  })

  it('returns the enhanced text and passes the session route through', async () => {
    const sessionRoute = { provider: 'p', model: 'm' }
    vi.mocked(sessionRouteOf).mockReturnValue(sessionRoute)
    vi.mocked(runEnhance).mockResolvedValue({ text: 'enhanced', provider: 'p', model: 'm', elapsedMs: 5 })
    const definition = captureDefinition()
    const result = await definition.handler(invocation('hello'))
    expect(result).toEqual({ kind: 'success', text: 'enhanced' })
    // The session route must be read from the invocation's session id and
    // handed to runEnhance unchanged — dropping either line regresses this.
    expect(sessionRouteOf).toHaveBeenCalledTimes(1)
    expect(sessionRouteOf).toHaveBeenCalledWith(expect.anything(), 's1')
    expect(runEnhance).toHaveBeenCalledTimes(1)
    const call = vi.mocked(runEnhance).mock.calls[0]!
    expect(call[2]).toEqual(expect.objectContaining({ text: 'hello', sessionId: 's1', sessionRoute }))
    expect(call[2].signal).toBeInstanceOf(AbortSignal)
  })

  it('returns a fidelity failure as an error in both locales instead of a successful rewrite', async () => {
    vi.mocked(runEnhance).mockResolvedValue({
      text: '请把版本升级到 v2.4.28。', provider: 'p', model: 'm', elapsedMs: 5,
      fidelity: {
        ok: false,
        checked: 2,
        mismatches: [
          { kind: 'number', value: 'v2.4.27', expected: 1, actual: 0 },
          { kind: 'number', value: '30', expected: 2, actual: 1 },
        ],
      },
    })
    const definition = captureDefinition()
    const zhResult = await definition.handler(invocation('请保留版本 v2.4.27，超时 30 秒，重试 30 秒。'))
    expect(zhResult.kind).toBe('error')
    const zhText = (zhResult as { text: string }).text
    expect(zhText).toContain('未通过保真校验')
    expect(zhText).toContain('"v2.4.27"')
    expect(zhText).toContain('需要 2 处，仅保留 1 处')
    expect(zhText).not.toContain('请把版本升级到 v2.4.28。')

    const enResult = await definition.handler(invocation('Keep version v2.4.27 and the 30 second timeout twice.'))
    expect(enResult.kind).toBe('error')
    const enText = (enResult as { text: string }).text
    expect(enText).toContain('did not pass the fidelity check')
    expect(enText).toContain('"v2.4.27"')
    expect(enText).toContain('(expected 2, found 1)')
    expect(enText).not.toContain('请把版本升级到 v2.4.28。')
  })

  it('still returns a successful result when the fidelity report passes', async () => {
    vi.mocked(runEnhance).mockResolvedValue({
      text: '请保留版本 v2.4.27。', provider: 'p', model: 'm', elapsedMs: 5,
      fidelity: { ok: true, checked: 1, mismatches: [] },
    })
    const definition = captureDefinition()
    await expect(definition.handler(invocation('保留版本 v2.4.27'))).resolves.toEqual({ kind: 'success', text: '请保留版本 v2.4.27。' })
  })

  it('maps a thrown failure through the error formatter in the detected locale', async () => {
    vi.mocked(runEnhance).mockRejectedValue(new Error('boom'))
    const definition = captureDefinition()
    const zhResult = await definition.handler(invocation('你好'))
    expect(zhResult.kind).toBe('error')
    expect((zhResult as { text: string }).text).toContain('增强失败')
    const enResult = await definition.handler(invocation('hello'))
    expect(enResult.kind).toBe('error')
    expect((enResult as { text: string }).text).toContain('Enhancement failed')
  })
})

describe('formatFidelityFailure', () => {
  it('lists at most eight mismatches, reports the rest, and clips long literals', () => {
    const mismatches = Array.from({ length: 10 }, (_, index) => ({
      kind: 'number' as const,
      value: index === 0 ? 'x'.repeat(100) : 'literal-' + index,
      expected: 1,
      actual: 0,
    }))
    const report = formatFidelityFailure({ ok: false, checked: 10, mismatches }, 'zh')
    expect(report).toContain('… 另有 2 项')
    expect(report).toContain('"' + 'x'.repeat(77) + '…"')
    expect(report).not.toContain('literal-9')
    expect(report.split('\n')).toHaveLength(10)
    const en = formatFidelityFailure({ ok: false, checked: 10, mismatches }, 'en')
    expect(en).toContain('… and 2 more')
    expect(en).toContain('Your original text is unchanged.')
  })
})

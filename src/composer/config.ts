/**
 * Input-enhance settings mapped from the plugin's single configuration.
 * Keeps the namespaced composer* fields separate from the rewrite fields.
 */
import type { Config } from '../config.ts'
import { detectExternalPredictionPlugin } from './profile-resolver.ts'

/** Engine-level prediction configuration consumed by the composer prediction engine. */
export type ComposerPluginConfig = {
  /** true forces prediction on, false turns it off, undefined auto-detects competing plugins. */
  prediction?: boolean
  provider?: string
  model?: string
  reasoningEffort?: string
  maxOutputTokens?: number
  timeoutMs?: number
  maxMessages?: number
  maxChars?: number
  maxSuggestions?: number
  maxToolNotes?: number
}

/** Whether the built-in prediction engine may run. */
export type PredictionDecision = {
  allowed: boolean
  conflictWith?: string
}

/**
 * Auto mode yields to a competing prediction plugin in the same profile;
 * explicit on/off always wins.
 */
export function resolvePredictionDecision(config: ComposerPluginConfig | undefined, ctx?: Parameters<typeof detectExternalPredictionPlugin>[1]): PredictionDecision {
  if (config !== null && typeof config === 'object') {
    if (config.prediction === false) return { allowed: false }
    if (config.prediction === true) return { allowed: true }
  }
  const conflictWith = detectExternalPredictionPlugin(undefined, ctx)
  if (conflictWith !== undefined) return { allowed: false, conflictWith }
  return { allowed: true }
}

/** Map the resolved plugin config onto the prediction engine's options. */
export function toComposerPluginConfig(config: Config): ComposerPluginConfig {
  const result: ComposerPluginConfig = {
    maxOutputTokens: config.composerMaxOutputTokens,
    timeoutMs: config.composerTimeoutMs,
    maxMessages: config.composerMaxMessages,
    maxChars: config.composerMaxChars,
    maxSuggestions: config.composerMaxSuggestions,
    maxToolNotes: config.composerMaxToolNotes,
  }
  if (config.composerPrediction === 'on') result.prediction = true
  else if (config.composerPrediction === 'off') result.prediction = false
  if (config.composerProvider !== undefined && config.composerModel !== undefined) {
    result.provider = config.composerProvider
    result.model = config.composerModel
  }
  if (config.composerReasoningEffort !== 'inherit') result.reasoningEffort = config.composerReasoningEffort
  return result
}

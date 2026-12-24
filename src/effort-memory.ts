/**
 * Remembers the reasoning effort the user last picked by hand.
 *
 * Choosing another model — or the same model under another account, which is a
 * separate route — makes the host submit that model's *default* effort, or none
 * at all. With a fixed default every switch therefore dropped the user back to
 * `medium`. Advertising the remembered effort as the default keeps the level
 * across switches without the host having to know about it.
 *
 * @module dsh-opendesign-multi-language/effort-memory
 */
import { PROVIDER_ID } from './config-contract.ts'

/** The parts of the host's default model selection this module reads. */
export interface ObservedSelection {
  readonly provider: string
  readonly model: string
  readonly reasoningEffort?: string
}

/** Tracks one remembered effort for the lifetime of the plugin. */
export interface EffortMemory {
  /** The remembered effort, or an empty string when the user never picked one. */
  current(): string
  /**
   * Feed the host's current selection.
   * @param selection - selection after a possible change; repeats are harmless.
   */
  observe(selection: ObservedSelection): void
}

/**
 * Whether a provider route is one of this plugin's.
 * @param provider - provider route id.
 * @returns true for the primary route and for every per-account route.
 */
export function isOwnRoute(provider: string): boolean {
  return provider === PROVIDER_ID || provider.startsWith(`${PROVIDER_ID}--`)
}

/**
 * Build the memory.
 *
 * Only a change of effort on an unchanged route counts as a choice. An effort
 * that arrives together with a new route was filled in by the host: learning it
 * would let a model that lacks the user's level (GLM offers no `medium`)
 * overwrite the preference just by being selected.
 * @param initial - effort stored by an earlier run, or an empty string.
 * @param onLearn - called with each newly learned effort, to persist it.
 * @returns the memory.
 */
export function createEffortMemory(initial: string, onLearn: (effort: string) => void): EffortMemory {
  let remembered = initial
  let previous: ObservedSelection | undefined
  return {
    current: () => remembered,
    observe: ({ provider, model, reasoningEffort }) => {
      const before = previous
      previous = { provider, model, ...(reasoningEffort === undefined ? {} : { reasoningEffort }) }
      if (reasoningEffort === undefined || reasoningEffort === remembered || !isOwnRoute(provider)) return
      const chosen = before === undefined
        // First sight of a selection saved before this build: adopt it once, so
        // the update itself does not reset the level already in use.
        ? remembered === ''
        : before.provider === provider && before.model === model && before.reasoningEffort !== reasoningEffort
      if (!chosen) return
      remembered = reasoningEffort
      onLearn(reasoningEffort)
    },
  }
}

/** The parts of the host's default model selection this module reads. */
export interface ObservedSelection {
    readonly provider: string;
    readonly model: string;
    readonly reasoningEffort?: string;
}
/** Tracks one remembered effort for the lifetime of the plugin. */
export interface EffortMemory {
    /** The remembered effort, or an empty string when the user never picked one. */
    current(): string;
    /**
     * Feed the host's current selection.
     * @param selection - selection after a possible change; repeats are harmless.
     */
    observe(selection: ObservedSelection): void;
}
/**
 * Whether a provider route is one of this plugin's.
 * @param provider - provider route id.
 * @returns true for the primary route and for every per-account route.
 */
export declare function isOwnRoute(provider: string): boolean;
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
export declare function createEffortMemory(initial: string, onLearn: (effort: string) => void): EffortMemory;

/** Add an account and store its key under a derived reference. */
export interface AddAccountCommand {
    readonly kind: 'add';
    /** Client-generated id, so a retried submission cannot create two rows. */
    readonly id: string;
    readonly name: string;
    /** The secret. Sent once, stored by the host, never returned. */
    readonly key: string;
    /** Console workspace id, when the user knows it. */
    readonly workspaceId?: string;
}
/** Remove one account and its stored key. */
export interface RemoveAccountCommand {
    readonly kind: 'remove';
    readonly ref: string;
}
/** Make one account the active one. */
export interface SelectAccountCommand {
    readonly kind: 'select';
    readonly ref: string;
}
/** Rename one account. */
export interface RenameAccountCommand {
    readonly kind: 'rename';
    readonly ref: string;
    readonly name: string;
}
/** Replace one account's stored key. */
export interface ReplaceKeyCommand {
    readonly kind: 'replace-key';
    readonly ref: string;
    /** The new secret; same handling as {@link AddAccountCommand.key}. */
    readonly key: string;
}
/** Configure optional console quota credentials for one account. */
export interface SetQuotaCredentialsCommand {
    readonly kind: 'set-quota';
    readonly ref: string;
    /** Console workspace id; empty string clears it. */
    readonly workspaceId?: string;
    /** Console session token; stored in credentials service, never in config. */
    readonly session?: string;
}
/** Turn automatic failover on or off. */
export interface AutoSwitchCommand {
    readonly kind: 'auto-switch';
    readonly value: boolean;
}
/** Every command the page may send. */
export type AccountCommand = AddAccountCommand | RemoveAccountCommand | SelectAccountCommand | RenameAccountCommand | ReplaceKeyCommand | SetQuotaCredentialsCommand | AutoSwitchCommand;
/**
 * Outcome of one command.
 *
 * `unknown` exists for the same reason the reference implementation has it: a
 * transport failure must not be reported as either acceptance or refusal, since
 * the write may or may not have landed.
 */
export type AccountCommandResult = 'applied' | 'rejected' | 'unknown';
/**
 * Validate one command arriving from the page.
 *
 * Everything crossing the wire is validated field by field: the command carries
 * a secret, so a shape error must be refused before anything is written.
 * @param value - decoded command.
 * @returns the validated command.
 * @throws {Error} when the command is not acceptable.
 */
export declare function parseAccountCommand(value: unknown): AccountCommand;
/**
 * Validate one command result.
 * @param value - decoded result.
 * @returns the result.
 * @throws {Error} when the value is not one of the three outcomes.
 */
export declare function parseCommandResult(value: unknown): AccountCommandResult;

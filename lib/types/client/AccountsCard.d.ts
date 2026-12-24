import type { ReactElement } from 'react';
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client';
import type { OpenDesignConfig } from '../config-contract.ts';
import type { UsageReport } from '../usage-ledger.ts';
import type { UsageSnapshot } from '../usage-contract.ts';
import type { ChannelState, ExecuteAccountCommand } from './accounts-controller.ts';
/**
 * Render the account card.
 * @param props - config form, current accounts, command executor, and optional usage report.
 * @returns the card.
 */
export declare function AccountsCard({ form, config, editable, execute, channelState, report, activeQuota, accountQuotas, onRefreshQuota, refreshingQuota }: {
    readonly form: ConfigForm<OpenDesignConfig>;
    readonly config: OpenDesignConfig | undefined;
    readonly editable: boolean;
    /** Sends an account command to the host, which owns credential storage. */
    readonly execute: ExecuteAccountCommand;
    /** Reads which step the command channel reached, for diagnostics. */
    readonly channelState: ChannelState;
    /** Trailing-window usage report, used to show per-key consumption inline. */
    readonly report?: UsageReport | undefined;
    /** Active account's quota reading (from `vela` or global console session). */
    readonly activeQuota?: UsageSnapshot | undefined;
    /** Per-account quota readings keyed by `apiKeyEnv`. */
    readonly accountQuotas?: Readonly<Record<string, UsageSnapshot>> | undefined;
    /** Trigger an immediate quota refresh for active and per-account sources. */
    readonly onRefreshQuota?: (() => void) | undefined;
    /** Whether a quota refresh is currently in flight. */
    readonly refreshingQuota?: boolean;
}): ReactElement;

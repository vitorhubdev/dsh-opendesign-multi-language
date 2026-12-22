/**
 * Control atoms for the plugin surfaces, styled to match the DSH shell's own
 * Switch and Button (see `@deepseek-ai/dsh-client-ui-primitives`).
 *
 * We render these locally rather than importing `dsh-client-ui-primitives`
 * because: (1) the running shell (0.3.x) publishes that package's client entry
 * under its root id, while older hosts only ship `./client` in 0.3+, and
 * (2) importing another package's CSS classes without its stylesheet installed
 * leaves unstyled controls. Matching its DOM structure and tokens gives the
 * exact shell look on every host version with zero module-table coupling.
 *
 * Two details from the official Switch module are copied verbatim on purpose:
 * the visual state keys off `aria-checked` (never a parallel class that could
 * disagree with what assistive tech announces), and the capsule sets
 * `corner-shape: round` so the host's global superellipse rule cannot square
 * off the thumb. Both fixes address the broken switches reported on 0.3.x.
 */
import type { ReactElement, ReactNode } from 'react';
/** Semantic tone for tags and status dots. */
export type ControlTone = 'neutral' | 'ok' | 'warn' | 'stop' | 'info';
/** Tag component props compatible with the previous `Badge` API. */
export interface TagProps {
    readonly tone?: ControlTone | undefined;
    readonly children: ReactNode;
}
/**
 * Read-only status tag matching the official `Tag` capsule: geometry and
 * token-driven fills from the shell palette, keyed off `data-tone`.
 */
export declare function Tag({ tone, children }: TagProps): ReactElement;
export interface SwitchProps {
    readonly checked: boolean;
    readonly onChange: (next: boolean) => void;
    readonly label: string;
    readonly disabled?: boolean | undefined;
    readonly title?: string | undefined;
    readonly className?: string | undefined;
}
/**
 * Two-state toggle matching the official shell `Switch` (36×20 track, 16px
 * thumb, `translateX(16px)` when on). Keys off `aria-checked` exclusively.
 */
export declare function Switch({ checked, onChange, label, disabled, title, className }: SwitchProps): ReactElement;
export interface ButtonProps {
    readonly children: ReactNode;
    readonly onClick?: (() => void) | undefined;
    readonly variant?: 'ghost' | 'primary' | 'danger' | 'outline' | undefined;
    readonly size?: 'sm' | 'md' | undefined;
    readonly disabled?: boolean | undefined;
    readonly title?: string | undefined;
    readonly type?: 'button' | 'submit' | undefined;
    readonly className?: string | undefined;
    readonly ariaPressed?: boolean | undefined;
}
/**
 * Shell-matched button: solid contrast fill for `primary` (the host's
 * `--dsw-alias-button-primary-fill` token, which is dark ink in light mode and
 * near-white in dark mode — never a blue gradient), quiet fill for ghost,
 * hairline border for outline, and error-tinted text for danger.
 */
export declare function Button({ children, onClick, variant, size, disabled, title, type, className, ariaPressed, }: ButtonProps): ReactElement;

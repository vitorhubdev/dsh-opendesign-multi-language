import type { ReactElement } from 'react';
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client';
import type { OpenDesignConfig } from '../config-contract.ts';
/** Infer the model vendor/company from its id for compact filter chips. */
export declare function vendorOf(modelId: string): string;
/**
 * Render the model list with editable parameters.
 */
export declare function ModelsCard({ form, config, editable }: {
    readonly form: ConfigForm<OpenDesignConfig>;
    readonly config: OpenDesignConfig | undefined;
    readonly editable: boolean;
}): ReactElement;

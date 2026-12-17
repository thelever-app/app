import type { MessagesParser, TranslationRequest } from '../translation/anthropic-translator.ts';
import { instruments } from './instruments.ts';

/** What each request to Claude is for. */
export type ClaudePurpose = 'filter' | 'translation' | 'facts-translation';

/** The Messages API as the client of Anthropic answers it, with the tokens each answer used. */
export interface MessagesWithUsage {
  parse(request: TranslationRequest): Promise<{
    readonly stop_reason: string | null;
    readonly parsed_output: unknown;
    readonly usage: { readonly input_tokens: number; readonly output_tokens: number };
  }>;
}

/**
 * The Messages API of one purpose, adding the tokens of each answer to the metric of the tokens of
 * Claude, with the model and the purpose and never who asked: what each use costs, in Cloud
 * Monitoring.
 */
export class MeteredMessages implements MessagesParser {
  readonly #messages: MessagesWithUsage;
  readonly #purpose: ClaudePurpose;

  constructor(messages: MessagesWithUsage, purpose: ClaudePurpose) {
    this.#messages = messages;
    this.#purpose = purpose;
  }

  async parse(
    request: TranslationRequest,
  ): Promise<{ readonly stop_reason: string | null; readonly parsed_output: unknown }> {
    const response = await this.#messages.parse(request);
    const attributes = { model: request.model, purpose: this.#purpose };
    const { claudeTokens } = instruments();
    claudeTokens.add(response.usage.input_tokens, { ...attributes, direction: 'input' });
    claudeTokens.add(response.usage.output_tokens, { ...attributes, direction: 'output' });
    return response;
  }
}

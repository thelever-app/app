// Runs the eval of the automatic filter against the Anthropic API: `pnpm eval:filter`, with
// ANTHROPIC_API_KEY in the environment or in .env. It reviews each dilemma of the reference set,
// one after the other, prints its verdict against the one expected and the accuracy, and ends with
// an error if any case fails. Every run is billed; `pnpm test` never runs it.
import Anthropic from '@anthropic-ai/sdk';
import { CATEGORIES, GAP_MARKER } from '@thelever-app/dilemmas';
import { evaluateFilter, FILTER_CASES, formatFilterEvaluation } from '@thelever-app/evals';
import { LanguageDto } from '@thelever-app/protocol';
import process from 'node:process';
import { AnthropicDilemmaFilter } from '../src/moderation/anthropic-dilemma-filter.ts';

const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');

const evaluation = await evaluateFilter(
  new AnthropicDilemmaFilter(new Anthropic({ apiKey }).messages),
  FILTER_CASES,
  { gapMarker: GAP_MARKER, categories: CATEGORIES, languages: LanguageDto.options },
);
console.log(formatFilterEvaluation(evaluation));
process.exitCode = evaluation.passed === evaluation.total ? 0 : 1;

import { APIConnectionError, APIError } from '@anthropic-ai/sdk';

/**
 * Whether the API could not answer now: no connection, too many requests, a fault of its own, or
 * the limit of spend of the organization or of its workspace, which it answers as a bad request.
 */
export function isUnavailable(error: unknown): error is APIError {
  if (error instanceof APIConnectionError) return true;
  if (!(error instanceof APIError) || error.status === undefined) return false;
  return (
    error.status === 429 ||
    error.status >= 500 ||
    (error.status === 400 && /usage limits/i.test(error.message))
  );
}

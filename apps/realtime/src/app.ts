import express, { type ErrorRequestHandler, type Express, type RequestHandler } from 'express';
import { cors } from './http/cors.ts';
import type { HttpEndpoint } from './http/http-endpoint.ts';
import { perIdentityLimit } from './http/per-identity-limit.ts';

export interface AppOptions {
  /** Runs before every endpoint that asks for authentication. */
  readonly authenticate: RequestHandler;
  /** Answers whatever an endpoint throws. */
  readonly errorHandler: ErrorRequestHandler;
  /** The origins the web is served from, which may read the answers. */
  readonly webOrigins: readonly string[];
}

/**
 * Builds the Express app without starting it, with the endpoints it is given.
 * It knows nothing about what they do: the composition root decides which ones there are.
 */
export function createApp(
  endpoints: readonly HttpEndpoint[],
  { authenticate, errorHandler, webOrigins }: AppOptions,
): Express {
  const app = express();

  app.use(cors(webOrigins));

  for (const endpoint of endpoints) {
    const limit = endpoint.perIdentityPerMinute;
    const guards = endpoint.authenticated
      ? [authenticate, ...(limit === undefined ? [] : [perIdentityLimit(limit)])]
      : [];
    const body = express.json(
      endpoint.bodyLimit === undefined ? {} : { limit: endpoint.bodyLimit },
    );
    app[endpoint.method](endpoint.path, body, ...guards, (req, res) => endpoint.handle(req, res));
  }

  app.use(errorHandler);

  return app;
}

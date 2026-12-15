import { createServer, type RequestListener, type Server } from 'node:http';
import { onTestFinished } from 'vitest';

/**
 * The app or server, listening on 127.0.0.1 until the test finishes. Supertest sends its requests to
 * 127.0.0.1 and, given a server that does not listen yet, listens on every address, where macOS may
 * give it a port that another program already holds on 127.0.0.1: that program would answer them.
 */
export async function onLoopback(app: RequestListener | Server): Promise<Server> {
  const server = typeof app === 'function' ? createServer(app) : app;
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  onTestFinished(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });
  return server;
}

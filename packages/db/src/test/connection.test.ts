import { createServer, connect, type AddressInfo, type Socket } from 'node:net';
import { sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../connection.ts';
import type { LogFields, Logger } from '../logger.ts';
import { useTestDatabase } from './support/test-database.ts';

const database = useTestDatabase();
const cleanups: (() => Promise<void>)[] = [];

afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) await cleanup();
});

/** A TCP proxy to the test database that can reset the connections it carries, as a network cut does. */
async function resettableProxy() {
  const target = new URL(database.url());
  const sockets: Socket[] = [];
  const server = createServer((socket) => {
    const upstream = connect(Number(target.port || 5432), target.hostname);
    for (const end of [socket, upstream]) {
      end.on('error', () => {});
      sockets.push(end);
    }
    socket.pipe(upstream).pipe(socket);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = new URL(target);
  url.hostname = '127.0.0.1';
  url.port = String((server.address() as AddressInfo).port);
  cleanups.push(async () => {
    for (const socket of sockets) socket.destroy();
    await new Promise((resolve) => server.close(resolve));
  });
  return {
    url: url.href,
    reset: () => {
      for (const socket of sockets.splice(0)) socket.resetAndDestroy();
    },
  };
}

function recordingLogger() {
  const warnings: { message: string; fields: LogFields | undefined }[] = [];
  const logger: Logger = {
    info: () => {},
    warn: (message, fields) => warnings.push({ message, fields }),
    error: () => {},
  };
  return { logger, warnings };
}

describe('openDatabase', () => {
  it('should survive a connection cut while a transaction holds it, and open another', async () => {
    // Arrange
    const proxy = await resettableProxy();
    const { logger, warnings } = recordingLogger();
    const { db, close } = await openDatabase(
      { kind: 'url', url: proxy.url },
      {
        maxConnections: 1,
        logger,
      },
    );
    cleanups.push(close);

    // Act
    const cut = db.transaction().execute(async (transaction) => {
      await sql`select 1`.execute(transaction);
      proxy.reset();
      await sql`select pg_sleep(1)`.execute(transaction);
    });

    // Assert
    await expect(cut).rejects.toThrow();
    expect(warnings).toEqual([
      { message: 'database connection ended while in use', fields: { cause: expect.any(String) } },
    ]);
    const { rows } = await sql<{ one: number }>`select 1 as one`.execute(db);
    expect(rows).toEqual([{ one: 1 }]);
  });

  it('should say once that a connection ended while a transaction holds it between queries', async () => {
    // Arrange
    const proxy = await resettableProxy();
    const { logger, warnings } = recordingLogger();
    const { db, close } = await openDatabase(
      { kind: 'url', url: proxy.url },
      {
        maxConnections: 1,
        logger,
      },
    );
    cleanups.push(close);

    // Act: the socket errs and then closes, both while no query runs on it.
    const cut = db.transaction().execute(async (transaction) => {
      await sql`select 1`.execute(transaction);
      proxy.reset();
      await new Promise((resolve) => setTimeout(resolve, 300));
      await sql`select 1`.execute(transaction);
    });

    // Assert
    await expect(cut).rejects.toThrow();
    expect(warnings).toEqual([
      { message: 'database connection ended while in use', fields: { cause: expect.any(String) } },
    ]);
  });

  it('should say once that an idle connection ended', async () => {
    // Arrange
    const proxy = await resettableProxy();
    const { logger, warnings } = recordingLogger();
    const { db, close } = await openDatabase(
      { kind: 'url', url: proxy.url },
      {
        maxConnections: 1,
        logger,
      },
    );
    cleanups.push(close);
    await sql`select 1`.execute(db);

    // Act
    proxy.reset();
    await expect.poll(() => warnings.length).toBe(1);

    // Assert
    expect(warnings).toEqual([
      { message: 'idle database connection ended', fields: { cause: expect.any(String) } },
    ]);
  });
});

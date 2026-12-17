import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ConsoleLogger,
  type Database,
  migrateToLatest,
  openDatabase,
  PostgresDilemmaRepository,
} from '@thelever-app/db';
import { onServer, urlOf } from '@thelever-app/db/test';
import { loadSeedDilemmas } from '@thelever-app/dilemmas/seed';
import {
  cachedSite,
  createSiteApp,
  InMemorySiteFiles,
  LANGUAGES as SITE_LANGUAGES,
} from '@thelever-app/site';
import type { Server } from 'node:http';
import { chromium, type Browser } from 'playwright';
import { loadTestDilemmas } from './test-catalog.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
/**
 * Each worker of a parallel run plays against a stack of its own, its ports one apart from the
 * previous worker's: its room server, its web, its database and its browser.
 */
const WORKER = Number(process.env.CUCUMBER_WORKER_ID ?? 0);
/**
 * From the port of apps/web/public/config.json, which the build copies to dist, or from
 * E2E_REALTIME_PORT when a room server for development already takes it; the browsers of the
 * scenarios are pointed at the one of their worker.
 */
const REALTIME_PORT = Number(process.env.E2E_REALTIME_PORT ?? 3000) + WORKER;
const WEB_PORT = 4173 + WORKER;
const SITE_PORT = 4273 + WORKER;
const READY_TIMEOUT_MS = 30_000;
/**
 * Test data: the access code of the run. The room server asks for it, as dev and prod do, and
 * every browser of a scenario has it, as a device where the player already wrote it.
 */
const ACCESS_CODE = 'e2e-access-code';
/**
 * The countries of DB-IP Lite the room server places each address in, as the image of dev and
 * prod carries them; downloaded once, where `pnpm countries:download` leaves them.
 */
const COUNTRIES_FILE = `${ROOT}node_modules/.cache/dbip/dbip-country-lite.mmdb`;
/** Locally, DATABASE_URL comes from the .env of the repo; in CI, from the workflow. */
const ENV_FILE = `${ROOT}.env`;

/**
 * The system the e2e scenarios play against, all of it on this machine: the room server, the
 * built web and a browser. The Auth emulator runs outside, around the whole test run.
 */
export interface E2eStack {
  readonly browser: Browser;
  /** Where the room server listens, for HTTP. */
  readonly realtimeUrl: string;
  /** Where the built web is served. */
  readonly webUrl: string;
  /** The database of the run, to read what the game keeps. */
  readonly databaseUrl: string;
  /** The Auth emulator, to sign in the players the scenario brings in without a screen. */
  readonly authEmulatorHost: string;
  /** The access code the room server asks for. */
  readonly accessCode: string;
  /** Where the service of the public web answers, as prod does, from the files of `siteFiles`. */
  readonly siteUrl: string;
  /** Where a step writes the public web it generates, which the service reads at once. */
  readonly siteFiles: InMemorySiteFiles;
  /** Where the room server writes the emails it sends, each in a JSON file, in the order sent. */
  readonly outbox: string;
  /**
   * The JSON file of what the automatic filter of the room server says of the dilemmas with each
   * word, which a step writes before the player saves one: approved for everyone without it.
   */
  readonly dilemmaFilterScript: string;
}

let running:
  | {
      readonly stack: E2eStack;
      readonly processes: readonly ChildProcess[];
      readonly site: Server;
      readonly database: string;
      /** Where the access code is, as Cloud Run mounts the secret. */
      readonly secrets: string;
    }
  | undefined;

/**
 * A database of its own for the run, migrated and with the seed dilemmas, as the migrate job
 * leaves one, and the test data the scenarios check.
 */
async function createE2eDatabase(): Promise<string> {
  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);
  const name = `thelever_e2e_${randomUUID().replaceAll('-', '')}`;
  await onServer((quote) => `CREATE DATABASE ${quote(name)}`);
  const { db, close } = await openDatabase<Database>(
    { kind: 'url', url: urlOf(name) },
    { maxConnections: 1, logger: new ConsoleLogger() },
  );
  try {
    await migrateToLatest(db);
    await loadSeedDilemmas(new PostgresDilemmaRepository(db));
    await loadTestDilemmas(new PostgresDilemmaRepository(db));
  } finally {
    await close();
  }
  return name;
}

async function dropE2eDatabase(name: string): Promise<void> {
  await onServer((quote) => `DROP DATABASE IF EXISTS ${quote(name)} WITH (FORCE)`);
}

export async function startE2eStack(): Promise<void> {
  const authEmulator = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  if (!authEmulator) throw new Error('No Auth emulator: run the e2e profile with pnpm test:e2e');

  const realtimeUrl = `http://localhost:${REALTIME_PORT}`;
  const webUrl = `http://localhost:${WEB_PORT}`;
  const siteUrl = `http://localhost:${SITE_PORT}`;
  // A server an earlier run left behind would answer in place of this run's, with other code and
  // another database: the run stops instead of playing against it.
  for (const url of [`${realtimeUrl}/health`, webUrl, siteUrl]) await free(url);
  const database = await createE2eDatabase();
  if (!existsSync(COUNTRIES_FILE)) {
    const download = spawnSync(
      'node',
      ['apps/realtime/scripts/download-countries.ts', COUNTRIES_FILE],
      { cwd: ROOT, stdio: 'inherit' },
    );
    if (download.status !== 0) {
      throw new Error('The countries of DB-IP Lite could not be downloaded');
    }
  }
  const secrets = await mkdtemp(join(tmpdir(), 'thelever-e2e-secrets-'));
  const accessCodeFile = join(secrets, 'access-code');
  await writeFile(accessCodeFile, ACCESS_CODE);
  const outbox = join(secrets, 'outbox');
  const dilemmaFilterScript = join(secrets, 'dilemma-filter.json');
  // The service of the public web in this process, as prod has it: nothing cached, so a page the
  // step just generated answers at once.
  const siteFiles = new InMemorySiteFiles();
  const site = await new Promise<Server>((resolve) => {
    const server = createSiteApp({
      site: cachedSite(siteFiles, 0),
      environment: 'prod',
      origin: siteUrl,
      languages: [...SITE_LANGUAGES.keys()],
    }).listen(SITE_PORT, () => resolve(server));
  });
  const [realtime, web] = [
    start('node', ['apps/realtime/src/server.ts'], {
      PORT: String(REALTIME_PORT),
      FIREBASE_PROJECT_ID: 'demo-thelever',
      FIREBASE_AUTH_EMULATOR_HOST: authEmulator,
      DATABASE_URL: urlOf(database),
      WEB_ORIGINS: webUrl,
      ACCESS_CODE_FILE: accessCodeFile,
      DBIP_COUNTRY_FILE: COUNTRIES_FILE,
      MAIL_OUTBOX_DIR: outbox,
      // The browsers subscribe to the notices of the daily reminder with it; none is sent.
      VAPID_PUBLIC_KEY: 'TestVapidPublicKey',
      // The e2e never asks Claude, though the .env has its key for the catalog import: the
      // scenario writes what the automatic filter says in this file.
      ANTHROPIC_API_KEY: '',
      DILEMMA_FILTER_SCRIPT: dilemmaFilterScript,
    }),
    start('pnpm', [
      '--filter',
      '@thelever-app/web',
      'exec',
      'vite',
      'preview',
      '--port',
      String(WEB_PORT),
      '--strictPort',
    ]),
  ];
  const processes = [realtime, web];
  try {
    await Promise.all([ready(`${realtimeUrl}/health`, realtime), ready(webUrl, web)]);
    // As a phone after the player touched it: the web may play sound without waiting for a gesture.
    const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
    running = {
      stack: {
        browser,
        realtimeUrl,
        webUrl,
        databaseUrl: urlOf(database),
        authEmulatorHost: authEmulator,
        accessCode: ACCESS_CODE,
        siteUrl,
        siteFiles,
        outbox,
        dilemmaFilterScript,
      },
      processes,
      site,
      database,
      secrets,
    };
  } catch (error) {
    await Promise.all(processes.map(stop));
    await new Promise((resolve) => site.close(resolve));
    await dropE2eDatabase(database);
    await rm(secrets, { recursive: true, force: true });
    throw error;
  }
}

export async function stopE2eStack(): Promise<void> {
  if (!running) return;
  const { stack, processes, site, database, secrets } = running;
  running = undefined;
  await stack.browser.close();
  await Promise.all(processes.map(stop));
  await new Promise((resolve) => site.close(resolve));
  await dropE2eDatabase(database);
  await rm(secrets, { recursive: true, force: true });
}

/** The stack a scenario plays against, once the test run has started it. */
export function e2eStack(): E2eStack {
  if (!running) throw new Error('The e2e stack is not running');
  return running.stack;
}

/** In a group of its own, so stopping it also stops what it started, as pnpm starts vite. */
function start(command: string, args: string[], env: Record<string, string> = {}): ChildProcess {
  return spawn(command, args, {
    cwd: ROOT,
    env: { ...process.env, ...env },
    detached: true,
    stdio: ['ignore', 'ignore', 'inherit'],
  });
}

/** Sends SIGTERM to the group and waits until the process exits, as the room server first leaves cleanly. */
async function stop(child: ChildProcess): Promise<void> {
  if (child.pid === undefined || child.exitCode !== null) return;
  const exited = new Promise((resolve) => child.once('exit', resolve));
  process.kill(-child.pid, 'SIGTERM');
  await exited;
}

/** Nothing answers at the address yet: no server of an earlier run is still on its port. */
async function free(url: string): Promise<void> {
  // A process that takes the connection and never answers holds the port all the same.
  const answered = await fetch(url, { signal: AbortSignal.timeout(2000) }).then(
    () => true,
    (error: unknown) => error instanceof DOMException && error.name === 'TimeoutError',
  );
  if (answered) {
    throw new Error(`${url} already answers: stop the servers an earlier run left on its port`);
  }
}

/** The process serves the address; it fails as soon as the process ends before it does. */
async function ready(url: string, child: ChildProcess): Promise<void> {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error(`What should serve ${url} ended before it did`);
    }
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`${url} did not answer in ${READY_TIMEOUT_MS / 1000} s`);
}

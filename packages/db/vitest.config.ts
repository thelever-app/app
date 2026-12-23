import { defineProject } from 'vitest/config';

// Run only by `pnpm test:db`: `pnpm test` leaves this project out, so it never needs PostgreSQL.
export default defineProject({
  test: {
    name: 'db',
    environment: 'node',
    // A test of a migration applies all those before it, which takes seconds on a busy computer.
    testTimeout: 15_000,
    globalSetup: ['./src/test/support/global-setup.ts'],
  },
});

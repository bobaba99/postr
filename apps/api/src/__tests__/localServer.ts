/**
 * Serves the app of a test on 127.0.0.1 alone, and closes it after the test.
 *
 * Given the bare app, supertest listens on every address, where macOS hands
 * out a port that another program already holds on 127.0.0.1; that program
 * then answers in place of the app
 * (docs/bugs/2026-12-24-api-test-answered-by-another-program.md).
 */
import { createServer, type Server } from 'node:http';
import type { Express } from 'express';
import { afterEach } from 'vitest';

let openServers: Server[] = [];

afterEach(async () => {
  const servers = openServers;
  openServers = [];
  await Promise.all(servers.map((server) => new Promise((closed) => server.close(closed))));
});

export async function serve(app: Express): Promise<Server> {
  const server = createServer(app);
  openServers = [...openServers, server];
  await new Promise<void>((listening) => server.listen(0, '127.0.0.1', listening));
  return server;
}

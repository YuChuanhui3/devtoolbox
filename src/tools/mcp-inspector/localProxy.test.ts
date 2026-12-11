// @vitest-environment node
import { createServer as createHttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createServer as createViteServer } from 'vite';
import { expect, test } from 'vitest';
import { localMcpProxy, readLocalMcpEndpoint } from '../../../scripts/local-mcp-proxy';
import { LOCAL_MCP_PATH } from './localEndpoint';

test('forwards the configured MCP path and session headers, and rejects cross-origin requests', async () => {
  const requests: Array<{ url?: string; origin?: string; cookie?: string; session?: string | string[] }> = [];
  const upstream = createHttpServer((request, response) => {
    requests.push({
      url: request.url,
      origin: request.headers.origin,
      cookie: request.headers.cookie,
      session: request.headers['mcp-session-id'],
    });
    request.resume();
    response.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Mcp-Session-Id': 'session',
      'Set-Cookie': 'mcp=private',
    }).end('data: {}\n\n');
  });
  await new Promise<void>((resolve) => upstream.listen(0, '127.0.0.1', resolve));
  const endpoint = new URL(`http://127.0.0.1:${(upstream.address() as AddressInfo).port}/mcp?fixed=1`);
  try {
    const server = await createViteServer({
      configFile: false,
      plugins: [localMcpProxy(endpoint)],
      server: { middlewareMode: true, hmr: false, watch: null },
      optimizeDeps: { noDiscovery: true, include: [] },
    });
    const browserOrigin = createHttpServer(server.middlewares);
    try {
      await new Promise<void>((resolve) => browserOrigin.listen(0, '127.0.0.1', resolve));
      const origin = `http://127.0.0.1:${(browserOrigin.address() as AddressInfo).port}`;
      const proxyUrl = origin + LOCAL_MCP_PATH + '?ignored=1';
      expect((await fetch(proxyUrl, { method: 'POST', headers: { Origin: 'https://example.test' } })).status).toBe(403);
      expect((await fetch(proxyUrl, { headers: { 'Sec-Fetch-Dest': 'document' } })).status).toBe(403);
      const result = await fetch(proxyUrl, {
        method: 'POST',
        headers: { Origin: origin, Cookie: 'toolbox=private', 'Mcp-Session-Id': 'client-session' },
      });
      expect(result.headers.get('mcp-session-id')).toBe('session');
      expect(result.headers.has('set-cookie')).toBe(false);
      expect(await result.text()).toBe('data: {}\n\n');
      expect(requests).toEqual([{ url: '/mcp?fixed=1', origin: endpoint.origin, session: 'client-session' }]);
    } finally {
      await new Promise<void>((resolve) => browserOrigin.close(() => resolve()));
      await server.close();
    }
  } finally {
    await new Promise<void>((resolve) => upstream.close(() => resolve()));
  }
});

test('rejects proxy targets outside loopback and URLs containing credentials', () => {
  expect(readLocalMcpEndpoint(undefined)).toBeUndefined();
  expect(() => readLocalMcpEndpoint('http://example.test/mcp')).toThrow('loopback');
  expect(() => readLocalMcpEndpoint('http://user@localhost:8766/mcp')).toThrow('credentials');
});

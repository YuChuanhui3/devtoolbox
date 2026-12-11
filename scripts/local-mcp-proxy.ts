import type { IncomingMessage } from 'node:http';
import type { Plugin, ProxyOptions } from 'vite';
import { LOCAL_MCP_PATH, isLoopbackHost } from '../src/tools/mcp-inspector/localEndpoint';

const loopbackPeers = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const methods = new Set(['GET', 'POST', 'DELETE']);

export function readLocalMcpEndpoint(value: string | undefined): URL | undefined {
  if (!value?.trim()) return undefined;
  const target = new URL(value);
  if (!['http:', 'https:'].includes(target.protocol) || !isLoopbackHost(target.hostname)
    || target.username || target.password || target.hash) {
    throw new Error('MCP_LOCAL_ENDPOINT must be a loopback HTTP(S) URL without credentials or a fragment.');
  }
  return target;
}

function allowLocalRequest(request: IncomingMessage) {
  const { host, origin, 'sec-fetch-site': site, 'sec-fetch-dest': destination } = request.headers;
  if (!host || !loopbackPeers.has(request.socket.remoteAddress ?? '') || (site && site !== 'same-origin')
    || (destination && destination !== 'empty')) {
    return false;
  }
  try {
    const url = new URL(`http://${host}`);
    return url.host === host && isLoopbackHost(url.hostname) && (!origin || origin === url.origin);
  } catch {
    return false;
  }
}

export function localMcpProxy(target: URL): Plugin {
  const route = `^${LOCAL_MCP_PATH}(?:\\?|$)`;
  const options: ProxyOptions = {
    target: target.origin,
    changeOrigin: true,
    rewrite: () => target.pathname + target.search,
    configure(proxy) {
      proxy.on('proxyReq', (outgoing, incoming) => {
        outgoing.removeHeader('cookie');
        if (incoming.headers.origin) outgoing.setHeader('origin', target.origin);
      });
      proxy.on('proxyRes', (upstream) => {
        delete upstream.headers['set-cookie'];
        delete upstream.headers['set-cookie2'];
        upstream.headers['x-content-type-options'] = 'nosniff';
      });
    },
  };
  return {
    name: 'local-mcp-proxy',
    apply: 'serve',
    config: () => ({
      server: { proxy: { [route]: options } },
      // Vite preview otherwise inherits server.proxy.
      preview: { proxy: {} },
    }),
    configureServer(server) {
      const matchesRoute = new RegExp(route);
      server.middlewares.use((request, response, next) => {
        if (!matchesRoute.test(request.url ?? '')) return next();
        if (!allowLocalRequest(request)) {
          response.writeHead(403).end('Local MCP requires a same-origin loopback request.');
          return;
        }
        if (!methods.has(request.method ?? '')) {
          response.writeHead(405, { Allow: 'GET, POST, DELETE' }).end();
          return;
        }
        next();
      });
    },
  };
}

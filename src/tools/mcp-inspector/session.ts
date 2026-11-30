import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { CfWorkerJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/cfworker';

export type TransportMode = 'http' | 'sse';
export const REQUEST_OPTIONS = { timeout: 15_000 };

export function createSession(url: URL, mode: TransportMode, token: string) {
  const controller = new AbortController();
  const transportOptions = {
    requestInit: { headers: token ? { Authorization: `Bearer ${token}` } : undefined },
    fetch: (input: Parameters<typeof fetch>[0], init?: RequestInit) => fetch(input, {
      ...init,
      credentials: 'omit',
      redirect: 'error',
      signal: init?.signal ? AbortSignal.any([init.signal, controller.signal]) : controller.signal,
    }),
  };
  const transport = mode === 'sse'
    ? new SSEClientTransport(url, transportOptions)
    : new StreamableHTTPClientTransport(url, transportOptions);
  const client = new Client({ name: 'DevToolbox MCP Inspector', version: '1.0.0' }, {
    jsonSchemaValidator: new CfWorkerJsonSchemaValidator(),
  });

  return {
    client,
    async connect() {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(REQUEST_OPTIONS.timeout)]);
      signal.throwIfAborted();
      let abort: () => void = () => {};
      try {
        await Promise.race([
          client.connect(transport, { ...REQUEST_OPTIONS, signal }),
          new Promise<never>((_, reject) => {
            abort = () => reject(signal.reason);
            signal.addEventListener('abort', abort, { once: true });
          }),
        ]);
      } finally {
        signal.removeEventListener('abort', abort);
      }
    },
    async close(terminate = false) {
      try {
        if (terminate && transport instanceof StreamableHTTPClientTransport && transport.sessionId) {
          const timeout = setTimeout(() => controller.abort(), 2_000);
          try {
            await transport.terminateSession();
          } finally {
            clearTimeout(timeout);
          }
        }
      } finally {
        controller.abort();
        await client.close();
      }
    },
  };
}

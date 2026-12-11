export const LOCAL_MCP_PATH = '/__mcp/local';

export function isLoopbackHost(hostname: string) {
  return ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
}

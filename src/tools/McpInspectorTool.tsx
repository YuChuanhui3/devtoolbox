import { useEffect, useRef, useState } from 'react';
import type { Prompt, Resource, Tool } from '@modelcontextprotocol/sdk/types.js';
import { CopyButton } from '@/components/tool/ToolActions';
import { ToolAlert } from '@/components/tool/ToolAlert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/Panel';
import { Segmented } from '@/components/ui/Segmented';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useI18n } from '@/i18n/I18nProvider';
import { isLoopbackHost, LOCAL_MCP_PATH } from './mcp-inspector/localEndpoint';
import { createSession, REQUEST_OPTIONS, type TransportMode } from './mcp-inspector/session';

const SECTIONS = [
  { value: 'tools', label: { zh: '工具', en: 'Tools' }, action: { zh: '调用工具', en: 'Call tool' }, method: 'tools/call' },
  { value: 'resources', label: { zh: '资源', en: 'Resources' }, action: { zh: '读取资源', en: 'Read resource' }, method: 'resources/read' },
  { value: 'prompts', label: { zh: '提示词', en: 'Prompts' }, action: { zh: '获取提示词', en: 'Get prompt' }, method: 'prompts/get' },
] as const;

type Session = ReturnType<typeof createSession>;
type Item = Tool | Resource | Prompt;
type Server = { name: string; version: string; sections: (typeof SECTIONS)[number][] };

function parseArguments(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? value as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

export default function McpInspectorTool() {
  const { t } = useI18n();
  const sessionRef = useRef<Session>(null);
  const [mode, setMode] = useState<TransportMode>('http');
  const [url, setUrl] = useState('');
  const [token, setToken] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [server, setServer] = useState<Server | null>(null);
  const [sectionId, setSectionId] = useState<(typeof SECTIONS)[number]['value']>('tools');
  const [items, setItems] = useState<Item[]>([]);
  const [cursor, setCursor] = useState<string>();
  const [selectedIndex, setSelectedIndex] = useState('');
  const [args, setArgs] = useState('{}');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [response, setResponse] = useState<{ method: string; body: unknown } | null>(null);
  const section = server?.sections.find(({ value }) => value === sectionId);
  const selected = selectedIndex === '' ? undefined : items[Number(selectedIndex)];
  const connectionLocked = connecting || Boolean(server);
  const localEndpoint = mode === 'http' && __LOCAL_MCP_ENDPOINT__ && isLoopbackHost(window.location.hostname)
    ? __LOCAL_MCP_ENDPOINT__
    : null;
  const responseText = response ? JSON.stringify(response.body, null, 2) : '';

  useEffect(() => () => {
    const session = sessionRef.current;
    sessionRef.current = null;
    void session?.close(true).catch(() => {});
  }, []);

  function resetList() {
    setItems([]);
    setCursor(undefined);
    setSelectedIndex('');
    setArgs('{}');
  }

  function disconnect() {
    const session = sessionRef.current;
    sessionRef.current = null;
    void session?.close(Boolean(server)).catch(() => {});
    setConnecting(false);
    setServer(null);
    setBusy('');
    setError('');
    setResponse(null);
    resetList();
  }

  async function connect() {
    if (sessionRef.current) return;
    setError('');
    setResponse(null);
    let endpoint: URL;
    try {
      endpoint = new URL(url.trim());
      if (!['https:', 'http:'].includes(endpoint.protocol) || endpoint.username || endpoint.password || endpoint.hash) throw new Error();
    } catch {
      setError(t({ zh: '请输入有效的 HTTP(S) 服务地址，地址中请勿包含账号密码或片段。', en: 'Enter a valid HTTP(S) server URL without credentials or a fragment.' }));
      return;
    }

    const requestUrl = endpoint.href === localEndpoint ? new URL(LOCAL_MCP_PATH, window.location.origin) : endpoint;
    const session = createSession(requestUrl, mode, token.trim());
    sessionRef.current = session;
    setConnecting(true);
    try {
      await session.connect();
      if (sessionRef.current !== session) return;
      session.client.onclose = () => {
        if (sessionRef.current !== session) return;
        disconnect();
        setError(t({ zh: '与 MCP 服务的连接已关闭。', en: 'The MCP connection closed.' }));
      };
      session.client.onerror = (cause) => {
        if (sessionRef.current === session) setError(cause.message);
      };
      const capabilities = session.client.getServerCapabilities();
      const info = session.client.getServerVersion();
      const sections = SECTIONS.filter(({ value }) => Boolean(capabilities?.[value]));
      setServer({ name: info?.name ?? endpoint.host, version: info?.version ?? '', sections });
      setSectionId(sections[0]?.value ?? 'tools');
      setResponse({ method: 'initialize', body: { serverInfo: info, capabilities, instructions: session.client.getInstructions() } });
    } catch (cause) {
      if (sessionRef.current !== session) return;
      disconnect();
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      if (sessionRef.current === session) setConnecting(false);
    }
  }

  async function request(method: string, run: (session: Session) => Promise<unknown>) {
    const session = sessionRef.current;
    if (!session || !server || busy) return;
    setBusy(method);
    setError('');
    setResponse(null);
    try {
      const body = await run(session);
      if (sessionRef.current === session) setResponse({ method, body });
    } catch (cause) {
      if (sessionRef.current === session) setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      if (sessionRef.current === session) setBusy('');
    }
  }

  function list(next?: string) {
    if (!section) return;
    const kind = section.value;
    if (next === undefined) resetList();
    void request(`${kind}/list`, async (session) => {
      const { client } = session;
      const params = next === undefined ? undefined : { cursor: next };
      const [result, page] = await (kind === 'tools'
        ? client.listTools(params, REQUEST_OPTIONS).then((result) => [result, result.tools] as const)
        : kind === 'resources'
          ? client.listResources(params, REQUEST_OPTIONS).then((result) => [result, result.resources] as const)
          : client.listPrompts(params, REQUEST_OPTIONS).then((result) => [result, result.prompts] as const));
      if (sessionRef.current === session) {
        setItems((previous) => next === undefined ? page : [...previous, ...page]);
        setCursor(result.nextCursor);
      }
      return result;
    });
  }

  function invoke() {
    if (!selected || !section) return;
    const { method } = section;
    if ('uri' in selected && typeof selected.uri === 'string') {
      const uri = selected.uri;
      void request(method, ({ client }) => client.readResource({ uri }, REQUEST_OPTIONS));
      return;
    }
    const parsed = parseArguments(args);
    if (!parsed) {
      setError(t({ zh: '参数必须是 JSON 对象。', en: 'Arguments must be a JSON object.' }));
      setResponse(null);
      return;
    }
    const { name } = selected;
    if (section.value === 'tools') {
      void request(method, ({ client }) => client.callTool({ name, arguments: parsed }, undefined, REQUEST_OPTIONS));
      return;
    }
    const entries = Object.entries(parsed);
    if (!entries.every((entry): entry is [string, string] => typeof entry[1] === 'string')) {
      setError(t({ zh: '提示词参数值必须是字符串。', en: 'Prompt argument values must be strings.' }));
      setResponse(null);
      return;
    }
    void request(method, ({ client }) => client.getPrompt({ name, arguments: Object.fromEntries(entries) }, REQUEST_OPTIONS));
  }

  return (
    <div className="space-y-4">
      <Panel title={t({ zh: '连接 MCP 服务', en: 'Connect to an MCP server' })}>
        <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void connect(); }}>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <label className="grid gap-1.5 text-xs font-medium text-ink-2">
              {t({ zh: '服务地址', en: 'Server URL' })}
              <Input mono required disabled={connectionLocked} value={url} onChange={(event) => setUrl(event.target.value)}
                placeholder={mode === 'http' ? 'https://example.com/mcp' : 'https://example.com/sse'} />
            </label>
            <div className="grid gap-1.5 text-xs font-medium text-ink-2">
              <span id="mcp-transport-label">{t({ zh: '传输方式', en: 'Transport' })}</span>
              <Select aria-labelledby="mcp-transport-label" disabled={connectionLocked} value={mode}
                onChange={({ target }) => setMode(target.value === 'sse' ? 'sse' : 'http')}>
                <option value="http">Streamable HTTP</option>
                <option value="sse">SSE</option>
              </Select>
            </div>
          </div>
          {localEndpoint && <div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
            <Button size="sm" disabled={connectionLocked} onClick={() => setUrl(localEndpoint)}>
              {t({ zh: '使用本地 MCP', en: 'Use local MCP' })}
            </Button>
            <span className="break-all font-mono">{localEndpoint}</span>
          </div>}
          <label className="grid gap-1.5 text-xs font-medium text-ink-2">
            {t({ zh: 'Bearer Token（可选）', en: 'Bearer token (optional)' })}
            <Input type="password" autoComplete="off" disabled={connectionLocked} value={token}
              onChange={(event) => setToken(event.target.value)} />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            {connectionLocked
              ? <Button key="disconnect" onClick={disconnect}>{connecting ? t({ zh: '取消', en: 'Cancel' }) : t({ zh: '断开', en: 'Disconnect' })}</Button>
              : <Button key="connect" type="submit" variant="primary">{t({ zh: '连接', en: 'Connect' })}</Button>}
            <span role="status" className="min-w-0 wrap-anywhere text-sm text-ink-2">
              {connecting && t({ zh: '正在连接…', en: 'Connecting…' })}
              {server && `${t({ zh: '已连接', en: 'Connected' })} · ${server.name} ${server.version}`}
            </span>
          </div>
          <p className="text-xs leading-5 text-ink-3">
            {t({
              zh: localEndpoint
                ? '已配置的本机 Streamable HTTP 地址会通过同源转发连接。其他地址由浏览器直连。'
                : '跨域直连需由服务端允许本站来源。有状态的 Streamable HTTP 还需暴露 Mcp-Session-Id 响应头。',
              en: localEndpoint
                ? 'The configured local Streamable HTTP endpoint uses the same-origin proxy. Other endpoints connect directly.'
                : 'Cross-origin servers must allow this origin. Stateful Streamable HTTP also requires the Mcp-Session-Id response header to be exposed.',
            })}
          </p>
        </form>
      </Panel>

      {error && <ToolAlert tone="error" title={{ zh: '操作失败', en: 'Operation failed' }}><p className="mt-1 wrap-anywhere">{error}</p></ToolAlert>}

      {server && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Panel title={t({ zh: '服务能力', en: 'Server capabilities' })} bodyClassName="space-y-3">
            {section ? (
              <>
                <Segmented value={section.value} ariaLabel={t({ zh: '服务能力', en: 'Server capabilities' })}
                  onChange={(value) => {
                    if (busy || value === sectionId) return;
                    setSectionId(value);
                    resetList();
                    setError('');
                  }}
                  options={server.sections.map(({ value, label }) => ({ value, label: t(label), disabled: Boolean(busy) }))} />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" disabled={Boolean(busy)} onClick={() => list()}>
                    {t({ zh: '获取列表', en: 'List' })}
                  </Button>
                  {cursor !== undefined && (
                    <Button size="sm" disabled={Boolean(busy)} onClick={() => list(cursor)}>
                      {t({ zh: '加载下一页', en: 'Load next page' })}
                    </Button>
                  )}
                </div>
                {items.length > 0 && (
                  <Select value={selectedIndex} wrapperClassName="w-full" disabled={Boolean(busy)} aria-label={t({ zh: '选择条目', en: 'Select an item' })}
                    onChange={({ target }) => { setSelectedIndex(target.value); setArgs('{}'); setError(''); }}>
                    {items.map((item, index) => <option key={index} value={String(index)}>{item.name}</option>)}
                  </Select>
                )}
                {selected && (
                  <>
                    {selected.description && <p className="wrap-anywhere text-sm text-ink-2">{selected.description}</p>}
                    {section.value !== 'resources' && (
                      <>
                        <details className="text-xs text-ink-2">
                          <summary className="cursor-pointer">{t({ zh: '参数定义', en: 'Argument definition' })}</summary>
                          <pre className="mt-2 max-h-48 overflow-auto rounded-md bg-surface-2 p-3">{JSON.stringify('inputSchema' in selected ? selected.inputSchema : 'arguments' in selected ? selected.arguments : [], null, 2)}</pre>
                        </details>
                        <label className="grid gap-1.5 text-xs font-medium text-ink-2">
                          {t({ zh: 'JSON 参数', en: 'JSON arguments' })}
                          <Textarea mono rows={4} spellCheck={false} disabled={Boolean(busy)} value={args} onChange={(event) => setArgs(event.target.value)} />
                        </label>
                      </>
                    )}
                    <Button variant="primary" size="sm" disabled={Boolean(busy)} onClick={invoke}>{t(section.action)}</Button>
                  </>
                )}
              </>
            ) : <p className="text-sm text-ink-2">{t({ zh: '服务未声明工具、资源或提示词能力。', en: 'The server did not advertise tools, resources, or prompts.' })}</p>}
          </Panel>
          <Panel title={t({ zh: '调试结果', en: 'Debug result' })} subtitle={response?.method ?? busy}
            actions={responseText && <CopyButton text={responseText} />}>
            {busy ? <p role="status" className="text-sm text-ink-2">{t({ zh: '正在请求…', en: 'Request in progress…' })}</p>
              : response && <pre className="max-h-[32rem] overflow-auto rounded-md bg-surface-2 p-3 font-mono text-xs leading-5 text-ink">{responseText}</pre>}
          </Panel>
        </div>
      )}
    </div>
  );
}

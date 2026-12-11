import { useId, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Archive, ChevronDown, FileCode2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import hljs from 'highlight.js/lib/core';
import nginx from 'highlight.js/lib/languages/nginx';
import { CopyButton, DownloadButton } from '@/components/tool/ToolActions';
import { ToolAlert } from '@/components/tool/ToolAlert';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/Panel';
import { Segmented } from '@/components/ui/Segmented';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import { useI18n } from '@/i18n/I18nProvider';
import type { L10n } from '@/i18n/locale';
import { downloadBlob } from '@/lib/download';
import { createZip } from '@/native-workspaces/whiteboard/zip.js';
import { globalSections, presets, siteSections, type Field, type Value } from './nginx-config/fields';
import {
  applyPreset, configurationError, decodeConfiguration, defaultGlobal, deploymentCommands,
  generateFiles, globalFieldEnabled, makeShareLink, newConfiguration, newSite, normalizedDomain, readShareLink,
  setValue, siteFieldEnabled, type Configuration,
} from './nginx-config/model';

const nginxHighlighter = hljs.newInstance();
nginxHighlighter.registerLanguage('nginx', nginx);

const archiveName = 'nginx-config.zip';
const resetConfirm = { zh: '确认重置？', en: 'Confirm reset?' };
const copyShare = { zh: '复制分享链接', en: 'Copy share link' };

function FieldControl({
  field, value, onChange, placeholder,
}: {
  field: Field;
  value: Value;
  onChange: (value: Value) => void;
  placeholder?: string;
}) {
  const { t } = useI18n();
  const id = useId();
  const label = t(field.label);
  const hint = field.hint ? t(field.hint) : undefined;

  if (typeof value === 'boolean') {
    return <Checkbox checked={value} onChange={onChange} label={label} description={hint} className="min-h-10 py-2" />;
  }

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-ink-2">{label}</label>
      {field.options ? (
        <Select
          id={id}
          value={value}
          wrapperClassName="w-full"
          aria-label={label}
          onChange={({ target }) => {
            const option = field.options?.find((item) => String(item.value) === target.value);
            if (option) onChange(option.value);
          }}
        >
          {field.options.map((item) => <option key={item.value} value={item.value}>{t(item.label)}</option>)}
        </Select>
      ) : field.key === 'contentSecurityPolicy' ? (
        <Textarea id={id} mono rows={3} value={value} spellCheck={false} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input
          id={id}
          mono
          value={value}
          placeholder={placeholder ?? field.placeholder}
          spellCheck={false}
          autoComplete="off"
          inputMode={typeof field.defaultValue === 'number' ? 'numeric' : undefined}

          aria-describedby={hint ? id + '-hint' : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {hint && <p id={id + '-hint'} className="mt-1 text-xs text-ink-3">{hint}</p>}
    </div>
  );
}

function CodePreview({ content, nginxConfig }: { content: string; nginxConfig: boolean }) {
  const { t } = useI18n();
  const markup = useMemo(() => nginxConfig ? nginxHighlighter.highlight(content, { language: 'nginx', ignoreIllegals: true }).value : undefined, [content, nginxConfig]);
  return (
    <pre
      tabIndex={0}
      aria-label={t({ zh: '配置内容', en: 'Configuration contents' })}
      className="code-scroll h-[27rem] overflow-auto bg-surface-2 p-4 font-mono text-xs leading-6 text-ink focus-visible:outline-2 focus-visible:outline-accent"
    >
      {markup === undefined ? <code>{content}</code> : <code dangerouslySetInnerHTML={{ __html: markup }} />}
    </pre>
  );
}

function CommandBlock({ label, content, description }: { label: L10n; content: string; description?: L10n }) {
  const { t } = useI18n();
  if (!content) return null;
  return (
    <section className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-ink">{t(label)}</h3>
        <CopyButton text={content} variant="ghost" />
      </div>
      {description && <p className="text-xs leading-5 text-ink-2">{t(description)}</p>}
      <pre className="code-scroll overflow-auto rounded-md bg-surface-2 p-3 font-mono text-xs leading-6 text-ink"><code>{content}</code></pre>
    </section>
  );
}

function DeploymentGuide({ config }: { config: Configuration }) {
  const { t } = useI18n();
  const commands = deploymentCommands(config);
  return (
    <details className="card-surface group min-w-0">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
        {t({ zh: '部署步骤', en: 'Setup commands' })}
        <ChevronDown className="size-4 shrink-0 text-ink-3 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="space-y-4 border-t border-line p-4">
        <CommandBlock label={{ zh: '备份并解压配置', en: 'Back up and extract configuration' }} content={commands.extract}
          description={{ zh: `先备份 ${commands.dir} 中的现有配置，再将 ZIP 上传到服务器并解压。命令会覆盖同名文件。`, en: `Back up the files in ${commands.dir}, upload the ZIP, then extract it. This command overwrites files with matching names.` }} />
        <CommandBlock label={{ zh: '启用站点', en: 'Enable sites' }} content={commands.links} />
        <CommandBlock label={{ zh: '生成 DH 参数', en: 'Generate DH parameters' }} content={commands.tls} />
        <CommandBlock label={{ zh: '申请 Let’s Encrypt 证书', en: 'Request Let’s Encrypt certificates' }} content={commands.certbot}
          description={{ zh: '首次申请前，先让域名指向服务器，并用临时 HTTP 站点从 ACME 验证目录提供 /.well-known/acme-challenge/。获取证书后，再加载生成的 HTTPS 配置。', en: 'For first issuance, point the domains at the server and use a temporary HTTP site to serve /.well-known/acme-challenge/ from the ACME webroot. Load the generated HTTPS config after the certificates exist.' }} />
        <CommandBlock label={{ zh: '检查并重新加载 Nginx', en: 'Check and reload Nginx' }} content={commands.reload} />
        <CommandBlock label={{ zh: '用 Docker Compose 启动', en: 'Start with Docker Compose' }} content={commands.docker}
          description={{ zh: '将 ZIP 解压到项目目录。按需挂载站点文件、证书和应用套接字，再启动容器。', en: 'Extract the ZIP into a project directory. Configure mounts for site files, certificates, and upstream sockets as needed, then start the container.' }} />
      </div>
    </details>
  );
}

function ConfigWorkspace({ incoming }: { incoming: string | null }) {
  const { t } = useI18n();
  const toast = useToast();
  const [initial] = useState(() => {
    if (incoming === null) return { config: newConfiguration(), invalid: false };
    try {
      return { config: decodeConfiguration(incoming), invalid: false };
    } catch {
      return { config: newConfiguration(), invalid: true };
    }
  });
  const [invalidLink, setInvalidLink] = useState(initial.invalid);
  const [config, setConfig] = useState(initial.config);
  const [siteIndex, setSiteIndex] = useState(0);
  const [scope, setScope] = useState<'site' | 'global'>('site');
  const [siteSection, setSiteSection] = useState('server');
  const [globalSection, setGlobalSection] = useState('nginx');
  const [file, setFile] = useState('nginx.conf');
  const preview = useRef<HTMLDivElement>(null);

  const site = config.sites[siteIndex];
  const isSite = scope === 'site';
  const sections = isSite ? siteSections : globalSections;
  const active = isSite ? siteSection : globalSection;
  const section = sections.find(({ key }) => key === active) ?? sections[0];
  const error = useMemo(() => configurationError(config), [config]);
  const shareLink = useMemo(() => error ? '' : makeShareLink(config, window.location.href), [config, error]);
  const files = useMemo(() => error ? {} : generateFiles(config, shareLink), [config, shareLink, error]);
  const paths = Object.keys(files);
  const selectedFile = Object.hasOwn(files, file) ? file : 'nginx.conf';
  const content = files[selectedFile] ?? '';

  const editSite = (update: (settings: typeof site) => typeof site) => {
    setInvalidLink(false);
    setConfig((current) => ({
      ...current,
      sites: current.sites.map((entry, index) => index === siteIndex ? update(entry) : entry),
    }));
  };

  const addSite = () => {
    let number = config.sites.length + 1;
    while (config.sites.some((site) => normalizedDomain(site) === `site-${number}.example.com`)) number++;
    setConfig((current) => ({ ...current, sites: [...current.sites, newSite(`site-${number}.example.com`)] }));
    setSiteIndex(config.sites.length);
    setSiteSection('server');
    setScope('site');
  };

  const removeSite = () => {
    setConfig((current) => ({ ...current, sites: current.sites.filter((_, index) => index !== siteIndex) }));
    setSiteIndex(Math.max(0, siteIndex - 1));
  };

  function editField(key: string, value: Value) {
    if (isSite) {
      editSite((settings) => setValue(settings, section.key, key, value));
    } else {
      setInvalidLink(false);
      setConfig((current) => ({ ...current, global: setValue(current.global, section.key, key, value) }));
    }
  }

  function downloadArchive() {
    const archive = createZip(paths.map((name) => ({ name, data: files[name] })));
    downloadBlob(archiveName, new Blob([archive], { type: 'application/zip' }));
    toast.success(t({ zh: '已开始下载', en: 'Download started' }));
  }

  return (
    <div className="space-y-3">
      {invalidLink && <ToolAlert tone="warning" title={{ zh: '分享链接无效，已打开默认配置。', en: 'This share link is invalid. Default settings are loaded.' }} />}
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Panel title={t({ zh: '配置设置', en: 'Configuration settings' })} bodyClassName="space-y-4"
          actions={<Button variant="ghost" size="sm" className="xl:hidden" onClick={() => {
            preview.current?.focus({ preventScroll: true });
            preview.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
          }}>
            <FileCode2 className="size-4" aria-hidden="true" />
            {t({ zh: '查看配置', en: 'View config' })}
          </Button>}
        >
          <Segmented
            value={scope}
            onChange={setScope}
            ariaLabel={t({ zh: '设置范围', en: 'Settings scope' })}
            options={[
              { value: 'site', label: t({ zh: '站点设置', en: 'Site settings' }) },
              { value: 'global', label: t({ zh: '全局设置', en: 'Global settings' }) },
            ]}
          />
          {isSite && (
            <div className="space-y-3 border-b border-line pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={siteIndex}
                  onChange={({ target }) => setSiteIndex(Number(target.value))}
                  aria-label={t({ zh: '当前站点', en: 'Current site' })}
                  wrapperClassName="min-w-44 flex-1"
                >
                  {config.sites.map((entry, index) => (
                    <option value={index} key={index}>{String(entry.server.domain).trim() || t({ zh: `站点 ${index + 1}`, en: `Site ${index + 1}` })}</option>
                  ))}
                </Select>
                <Button onClick={addSite}>
                  <Plus className="size-4" aria-hidden="true" />
                  {t({ zh: '添加站点', en: 'Add site' })}
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select value="" placeholder={{ zh: '应用站点预设', en: 'Apply a site preset' }}
                  aria-label={t({ zh: '应用站点预设', en: 'Apply a site preset' })}
                  wrapperClassName="min-w-40 flex-1"
                  onChange={({ target }) => {
                    editSite((settings) => applyPreset(settings, target.value));
                    toast.success(t({ zh: '已应用站点预设', en: 'Site preset applied' }));
                  }}
                >
                  {presets.map(({ key, label }) => <option key={key} value={key}>{t(label)}</option>)}
                </Select>
                {config.sites.length > 1 && (
                  <ConfirmButton key={siteIndex} size="sm" onConfirm={removeSite} confirmLabel={{ zh: '确认删除？', en: 'Remove site?' }}>
                    <Trash2 className="size-4" aria-hidden="true" />
                    {t({ zh: '删除站点', en: 'Remove site' })}
                  </ConfirmButton>
                )}
              </div>
            </div>
          )}
          <Segmented value={active} size="sm"
            onChange={isSite ? setSiteSection : setGlobalSection}
            ariaLabel={t({ zh: '配置选项', en: 'Option groups' })}
            options={sections.map(({ key, label }) => ({ value: key, label: t(label) }))}
          />
          <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
            {section.fields.filter(({ key }) => isSite ? siteFieldEnabled(site, section.key, key) : globalFieldEnabled(config, section.key, key))
              .map((field) => {
                const domain = normalizedDomain(site) || 'example.com';
                const placeholder = isSite && section.key === 'server' && field.key === 'path' ? `/var/www/${domain}`
                  : isSite && field.key === 'letsEncryptEmail' ? `info@${domain}` : undefined;
                const wide = field.key === 'contentSecurityPolicy' || field.key === 'domain';
                return (
                  <div key={section.key + '/' + field.key} className={wide ? 'min-w-0 sm:col-span-2' : 'min-w-0'}>
                    <FieldControl field={field} placeholder={placeholder}
                      value={(isSite ? site : config.global)[section.key][field.key]}
                      onChange={(value) => editField(field.key, value)}
                    />
                  </div>
                );
              })}
          </div>
          {!isSite && section.key === 'python' && !config.sites.some((entry) => entry.python.python) && (
            <p className="text-xs text-ink-3">{t({ zh: '请先为至少一个站点启用 Python。', en: 'Enable Python on at least one site to configure uWSGI.' })}</p>
          )}
          {!isSite && section.key === 'reverseProxy' && !config.sites.some((entry) => entry.reverseProxy.reverseProxy) && (
            <p className="text-xs text-ink-3">{t({ zh: '请先为至少一个站点启用反向代理。', en: 'Enable reverse proxying on at least one site to configure these settings.' })}</p>
          )}
          {!isSite && section.key === 'docker' && config.global.docker.dockerfile && (
            <p className="text-xs text-ink-3">{t({ zh: '容器使用 nginx 用户，并将配置放在 /etc/nginx。', en: 'The container uses the nginx user and reads its configuration from /etc/nginx.' })}</p>
          )}
        </Panel>
        <div ref={preview} tabIndex={-1} className="min-w-0 scroll-mt-20 rounded-card focus-visible:outline-2 focus-visible:outline-accent">
          <Panel title={t({ zh: '配置文件', en: 'Configuration files' })}
            subtitle={t({ zh: `${paths.length} 个文件`, en: `${paths.length} files` })}
            actions={<Button size="sm" variant="primary" disabled={!paths.length} onClick={downloadArchive}>
              <Archive className="size-4" aria-hidden="true" />
              {t({ zh: '下载 ZIP', en: 'Download ZIP' })}
            </Button>}
            noPadding
          >
            {error ? (
              <div className="p-4"><ToolAlert tone="error" title={error} /></div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
                  <Select
                    value={selectedFile}
                    onChange={({ target }) => setFile(target.value)}
                    aria-label={t({ zh: '配置文件路径', en: 'Configuration file path' })}
                    wrapperClassName="min-w-44 flex-1 font-mono"
                    size="sm"
                  >
                    {paths.map((path) => <option value={path} key={path}>{path}</option>)}
                  </Select>
                  <CopyButton text={content} />
                  <DownloadButton filename={selectedFile.split('/').at(-1) ?? selectedFile} content={content} />
                </div>
                <CodePreview key={selectedFile} content={content} nginxConfig={selectedFile.endsWith('.conf')} />
              </>
            )}
          </Panel>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <CopyButton text={shareLink} label={copyShare} />
        <ConfirmButton size="sm" key={scope + siteIndex} confirmLabel={resetConfirm} onConfirm={() => {
          if (isSite) editSite((settings) => newSite(String(settings.server.domain)));
          else setConfig((current) => ({ ...current, global: defaultGlobal() }));
        }}>
          <RotateCcw className="size-3.5" aria-hidden="true" />
          {isSite ? t({ zh: '重置当前站点', en: 'Reset current site' }) : t({ zh: '重置全局设置', en: 'Reset global settings' })}
        </ConfirmButton>
        {config.sites.length > 1 && <ConfirmButton size="sm" confirmLabel={resetConfirm} onConfirm={() => {
          setConfig((current) => ({ ...current, sites: current.sites.map((site) => newSite(String(site.server.domain))) }));
        }}>{t({ zh: '重置全部站点', en: 'Reset all sites' })}</ConfirmButton>}
      </div>
      {!error && <DeploymentGuide config={config} />}
      <p className="text-xs text-ink-3">
        {t({ zh: '配置在浏览器内生成。分享链接包含你的设置。生成逻辑源自', en: 'Generated locally in your browser. Share links include your settings. Based on' })}{' '}
        <a className="text-accent-strong underline underline-offset-3" href="https://github.com/digitalocean/nginxconfig.io" target="_blank" rel="noreferrer">DigitalOcean NGINXConfig</a>
        {' · MIT'}
      </p>
    </div>
  );
}

export default function NginxConfigTool() {
  const location = useLocation();
  const incoming = readShareLink({ ...location, protocol: window.location.protocol });
  return <ConfigWorkspace key={incoming ?? ''} incoming={incoming} />;
}

// Settings adapter for the DigitalOcean NGINXConfig generators under upstream/.
import { tl, type L10n } from '@/i18n/locale';
import generate from './upstream/generators/index.js';
import sslProfiles from './upstream/util/ssl_profiles.js';
import { globalSections, siteSections, type Field, type Settings, type Value } from './fields';

export interface Configuration {
  sites: Settings[];
  global: Settings;
}

const defaults = (sections: typeof siteSections): Settings => Object.fromEntries(
  sections.map(({ key, fields }) => [key, Object.fromEntries(fields.map((field) => [field.key, field.defaultValue]))]),
);

export const newSite = (domain = 'example.com'): Settings => {
  const site = defaults(siteSections);
  site.server.domain = domain;
  return site;
};
export const newConfiguration = (): Configuration => ({ sites: [newSite()], global: defaults(globalSections) });
export const defaultGlobal = () => defaults(globalSections);

export function setValue(settings: Settings, section: string, key: string, value: Value): Settings {
  let next = { ...settings, [section]: { ...settings[section], [key]: value } };
  if (value === true && ['php', 'python', 'reverseProxy'].includes(section) && key === section) {
    for (const group of ['php', 'python', 'reverseProxy']) {
      if (group !== section) next = { ...next, [group]: { ...next[group], [group]: false } };
    }
  }
  return next;
}

export function applyPreset(site: Settings, preset: string): Settings {
  const cms = ['wordPress', 'drupal', 'magento', 'joomla'];
  const next: Settings = {
    ...site,
    php: { ...site.php, php: preset === 'php' || preset === 'spa' || cms.includes(preset) },
    python: { python: preset === 'django', djangoRules: preset === 'django' },
    reverseProxy: { ...site.reverseProxy, reverseProxy: preset === 'node' },
    routing: { ...site.routing, root: preset !== 'node' && preset !== 'django' },
  };
  for (const name of cms) next.php[name + 'Rules'] = name === preset;
  const html = preset === 'frontend' || preset === 'spa';
  next.routing.index = html ? 'index.html' : 'index.php';
  next.routing.fallbackHtml = html;
  next.routing.fallbackPhp = preset !== 'frontend';
  return next;
}

export function normalizedDomain(site: Settings): string {
  const raw = String(site.server.domain).trim().toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
  if (!raw || /[\s:/\\@%?#*]/.test(raw)) return '';
  try {
    const hostname = new URL(`http://${raw}`).hostname;
    const valid = hostname.length <= 253 && hostname.split('.').every(
      (label) => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/.test(label),
    );
    return valid ? hostname : '';
  } catch {
    return '';
  }
}

const hasWww = (site: Settings) => Boolean(site.server.wwwSubdomain) || /^www\./i.test(String(site.server.domain).trim());
const hasCertbot = (site: Settings) => site.https.https && site.https.certType === 'letsEncrypt';

export function siteFieldEnabled(site: Settings, section: string, key: string): boolean {
  switch (section) {
    case 'server':
      if (key === 'cdnSubdomain') return hasWww(site);
      return true;
    case 'https':
      if (key === 'https') return true;
      if (!site.https.https) return false;
      if (key === 'hstsSubdomains') return Boolean(site.https.hsts);
      if (key === 'hstsPreload') return Boolean(site.https.hsts && site.https.hstsSubdomains);
      if (key === 'letsEncryptEmail') return Boolean(hasCertbot(site));
      if (key === 'sslCertificate' || key === 'sslCertificateKey') return site.https.certType === 'custom';
      return true;
    case 'routing':
      if (key === 'fallbackPhpPath') return Boolean(site.routing.root && site.php.php && site.routing.fallbackHtml && site.routing.fallbackPhp);
      if (key === 'legacyPhpRouting') return Boolean(site.php.php);
      if (key === 'fallbackPhp') return Boolean(site.routing.root && site.php.php);
      return key === 'root' || Boolean(site.routing.root);
    case 'php':
      if (key === 'php') return true;
      if (key.endsWith('Custom')) return Boolean(site.php.php && site.php[key.slice(0, -6)] === 'custom');
      return Boolean(site.php.php);
    case 'logging':
      if (key === 'errorLogPath') return site.logging.errorLogLevel !== 'none';
      return true;
    case 'python':
      return key === 'python' || Boolean(site.python.python);
    case 'reverseProxy':
      return key === 'reverseProxy' || Boolean(site.reverseProxy.reverseProxy);
    case 'restrict':
      return key !== 'responseCode' || Object.entries(site.restrict).some(([name, value]) => name.endsWith('Method') && value);
    default:
      return true;
  }
}

export function globalFieldEnabled({ global, sites }: Configuration, section: string, key: string): boolean {
  switch (section) {
    case 'https':
      if (key === 'portReuse') return true;
      if (key.startsWith('letsEncrypt')) return sites.some(hasCertbot);
      if (!sites.some((site) => site.https.https)) return false;
      return !key.endsWith('Type') || Boolean(global.https[key.slice(0, -4)]);
    case 'nginx':
      return !global.docker.dockerfile || !['nginxConfigDirectory', 'user'].includes(key);
    case 'logging':
      if (key === 'errorLogPath' || key === 'errorLogLevel') return Boolean(global.logging.errorLogEnabled);
      return ['errorLogEnabled', 'logNotFound', 'cloudflare'].includes(key) || Boolean(global.logging.cloudflare);
    case 'security':
      return key !== 'securityTxtPath' || Boolean(global.security.securityTxt);
    case 'reverseProxy':
      return sites.some((site) => site.reverseProxy.reverseProxy);
    case 'python':
      return sites.some((site) => site.python.python);
    case 'docker':
      return key !== 'dockerCompose' || Boolean(global.docker.dockerfile);
    case 'tools':
      return key !== 'symlinkVhost' || Boolean(global.tools.modularizedStructure);
    default:
      return true;
  }
}

type Computed = Record<string, Record<string, { value: Value; computed: Value }>>;

function computedSettings(
  sections: typeof siteSections,
  settings: Settings,
  enabled: (section: string, key: string) => boolean,
): Computed {
  return Object.fromEntries(sections.map(({ key, fields }) => [key, Object.fromEntries(fields.map((field) => {
    const value = settings[key][field.key];
    const computed = enabled(key, field.key)
      ? typeof field.defaultValue === 'number' ? Number(value) : typeof value === 'string' ? value.trim() : value
      : typeof field.defaultValue === 'boolean' ? false : '';
    return [field.key, { value: computed, computed }];
  }))]));
}

function computeSite(site: Settings): Computed {
  const result = computedSettings(siteSections, site, (section, key) => siteFieldEnabled(site, section, key));
  const domain = normalizedDomain(site);
  result.server.domain.computed = domain;
  result.server.wwwSubdomain.computed = hasWww(site);
  result.server.path.computed = String(result.server.path.computed || `/var/www/${domain}`).replace(/\/+$/, '');
  if (hasCertbot(site)) result.https.letsEncryptEmail.computed ||= `info@${domain}`;
  if (result.logging.errorLogLevel.computed === 'none') result.logging.errorLogPath.computed = '/dev/null';
  result.logging.accessLogPath.computed ||= '/var/log/nginx/access.log';
  result.onion.onionLocation.computed = String(result.onion.onionLocation.computed).replace(/^https?:\/\//i, '');
  return result;
}

function computeGlobal(config: Configuration): Computed {
  const global = computedSettings(globalSections, config.global, (section, key) => globalFieldEnabled(config, section, key));
  if (global.docker.dockerfile.computed) {
    global.nginx.nginxConfigDirectory.computed = '/etc/nginx';
    global.nginx.user.computed = 'nginx';
  }
  global.nginx.nginxConfigDirectory.computed = String(global.nginx.nginxConfigDirectory.computed).replace(/\/+$/, '') || '/etc/nginx';
  global.logging.errorLogPath.computed ||= '/var/log/nginx/error.log';
  for (const key of ['proxyConnectTimeout', 'proxySendTimeout', 'proxyReadTimeout']) {
    global.reverseProxy[key].computed = `${global.reverseProxy[key].computed}s`;
  }
  return global;
}

function validInput(section: string, field: Field, value: Value): boolean {
  if (field.options || typeof value === 'boolean') return true;
  if (typeof field.defaultValue === 'number') {
    const min = field.key === 'responseCode' ? 100 : field.key.endsWith('Timeout') ? 1 : 0;
    const max = field.key === 'responseCode' ? 599 : 2147483647;
    return /^\d+$/.test(String(value)) && Number(value) >= min && Number(value) <= max;
  }
  const input = String(value).trim();
  if (/[\x00-\x1f\x7f]/.test(String(value))) return false;
  if (field.key.endsWith('Policy')) return true;
  if (/[;{}"'\\#]/.test(input)) return false;
  switch (field.key) {
    case 'domain':
      return true;
    case 'listenIpv4':
      return input === '*' || (/^\d{1,3}(\.\d{1,3}){3}$/.test(input) && input.split('.').every((part) => Number(part) <= 255));
    case 'listenIpv6':
      if (!input) return true;
      try { return /^[a-f\d:.]+$/i.test(input) && Boolean(new URL(`http://[${input}]`)); } catch { return false; }
    case 'letsEncryptEmail':
      return !input || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input);
    case 'proxyPass':
      try {
        const url = new URL(input);
        return /^https?:\/\//i.test(input) && !/\s/.test(input) && !url.username && !url.password && !url.hash;
      } catch { return false; }
    case 'path':
      if (section === 'reverseProxy') return /^\/[^\s]*$/.test(input);
      return !input || /^\/[^\s]*$/.test(input);
    case 'documentRoot':
      return !input || /^\/[^\s]*$/.test(input);
    case 'nginxConfigDirectory':
    case 'letsEncryptRoot':
    case 'letsEncryptCertRoot':
      return /^\/[^\s]+$/.test(input);
    case 'fallbackPhpPath':
      return /^\/[\w./~-]*$/.test(input);
    case 'accessLogParameters':
      return true;
    case 'onionLocation':
      return !input || /^(https?:\/\/)?[a-z\d]+\.onion$/i.test(input);
    default:
      if (field.key.endsWith('Expiration')) return !input || /^(?:off|max|epoch|[+-]?(?=\d)(?:\d+[yMwdhms])*\d*)$/.test(input);
      if (['user', 'proxyHostHeader', 'pythonServer', 'securityTxtPath', 'phpServerCustom', 'phpBackupServerCustom'].includes(field.key)) {
        return Boolean(input) && !/\s/.test(input);
      }
      return !/\s/.test(input);
  }
}

export function configurationError(config: Configuration): L10n | undefined {
  const names = new Set<string>();
  for (const [index, site] of config.sites.entries()) {
    const domain = normalizedDomain(site);
    if (!domain) return { zh: `第 ${index + 1} 个站点的域名无效。`, en: `Enter a valid domain for site ${index + 1}.` };
    const hosts = [domain];
    if (hasWww(site)) hosts.push(`www.${domain}`);
    if (hasWww(site) && site.server.cdnSubdomain) hosts.push(`cdn.${domain}`);
    if (hosts.some((host) => names.has(host))) return { zh: `站点域名冲突：${domain}`, en: `Overlapping site domain: ${domain}` };
    hosts.forEach((host) => names.add(host));
    for (const { key, fields } of siteSections) {
      const invalid = fields.find((field) => siteFieldEnabled(site, key, field.key) && !validInput(key, field, site[key][field.key]));
      if (invalid) {
        return {
          zh: `${domain} 的「${tl(invalid.label, 'zh')}」格式无效。`,
          en: `${domain}: enter a valid value for ${tl(invalid.label, 'en')}.`,
        };
      }
    }
  }
  for (const { key, fields } of globalSections) {
    const invalid = fields.find((field) => globalFieldEnabled(config, key, field.key) && !validInput(key, field, config.global[key][field.key]));
    if (invalid) {
      return {
        zh: `全局设置「${tl(invalid.label, 'zh')}」格式无效。`,
        en: `Global settings: enter a valid value for ${tl(invalid.label, 'en')}.`,
      };
    }
  }
  return undefined;
}

export function generateFiles(config: Configuration, shareLink: string): Record<string, string> {
  const files = generate(config.sites.map(computeSite), computeGlobal(config));
  for (const [path, content] of Object.entries(files)) files[path] = content.trimEnd() + '\n';
  return { ...files, 'nginxconfig.txt': shareLink + '\n' };
}

function delta(settings: Settings, sections: typeof siteSections): Settings {
  return Object.fromEntries(sections.flatMap(({ key, fields }) => {
    const changed = fields.filter(({ key: name, defaultValue }) => settings[key][name] !== defaultValue);
    return changed.length ? [[key, Object.fromEntries(changed.map(({ key: name }) => [name, settings[key][name]]))]] : [];
  }));
}

export function encodeConfiguration(config: Configuration): string {
  return JSON.stringify({ sites: config.sites.map((site) => delta(site, siteSections)), global: delta(config.global, globalSections) });
}

const shareParameter = 'nginx';

export function makeShareLink(config: Configuration, href: string): string {
  const url = new URL(href);
  const params = new URLSearchParams({ [shareParameter]: encodeConfiguration(config) });
  url.search = '';
  url.hash = url.protocol === 'file:' ? `/tools/nginx-config?${params}` : params.toString();
  return url.href;
}

export function readShareLink(location: { protocol: string; search: string; hash: string }): string | null {
  const params = new URLSearchParams(location.protocol === 'file:' ? location.search : location.hash.slice(1));
  return params.get(shareParameter);
}

function object(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>;
  throw new Error('Invalid configuration');
}

function readSettings(input: unknown, sections: typeof siteSections): Settings {
  const data = object(input);
  return Object.fromEntries(sections.map(({ key, fields }) => {
    const group = Object.hasOwn(data, key) ? object(data[key]) : {};
    return [key, Object.fromEntries(fields.map(({ key: name, defaultValue, options }) => {
      const value = Object.hasOwn(group, name) ? group[name] : defaultValue;
      if (options ? !options.some((option) => option.value === value)
        : typeof defaultValue === 'number' ? !['number', 'string'].includes(typeof value)
        : typeof value !== typeof defaultValue) throw new Error('Invalid setting');
      return [name, value as Value];
    }))];
  }));
}

export function decodeConfiguration(input: string): Configuration {
  const parsed = object(JSON.parse(input));
  if (!Array.isArray(parsed.sites) || !parsed.sites.length) throw new Error('Invalid site list');
  return {
    sites: parsed.sites.map((site) => {
      const result = readSettings(site, siteSections);
      if (result.reverseProxy.reverseProxy) return setValue(result, 'reverseProxy', 'reverseProxy', true);
      if (result.python.python) return setValue(result, 'python', 'python', true);
      return result;
    }),
    global: readSettings(parsed.global, globalSections),
  };
}

const quote = (value: Value) => "'" + String(value).replace(/'/g, "'\\''") + "'";

export function deploymentCommands(config: Configuration) {
  const global = computeGlobal(config);
  const sites = config.sites.map(computeSite);
  const dir = global.nginx.nginxConfigDirectory.computed;
  const usingCertbot = sites.filter((site) => site.https.certType.computed === 'letsEncrypt');
  const acmeRoot = global.https.letsEncryptRoot.computed;
  const profile = global.https.sslProfile.computed;
  const dhSize = typeof profile === 'string' && Object.hasOwn(sslProfiles, profile) ? sslProfiles[profile].dh_param_size : 0;
  return {
    dir: String(dir),
    docker: global.docker.dockerCompose.computed ? 'docker compose up -d --build' : '',
    extract: `sudo unzip -o nginx-config.zip -d ${quote(dir)}`,
    links: global.tools.symlinkVhost.computed ? [
      `sudo mkdir -p ${quote(dir + '/sites-enabled')}`,
      ...sites.map((site) => {
        const file = `/${site.server.domain.computed}.conf`;
        return `sudo ln -sfn ${quote('../sites-available' + file)} ${quote(dir + '/sites-enabled' + file)}`;
      }),
    ].join('\n') : '',
    tls: dhSize ? `sudo openssl dhparam -out ${quote(dir + '/dhparam.pem')} ${dhSize}` : '',
    certbot: usingCertbot.length ? [
      `sudo mkdir -p ${quote(acmeRoot)}`,
      ...usingCertbot.map((site) => {
        const domain = site.server.domain.computed;
        const names = [domain];
        if (site.server.wwwSubdomain.computed) names.push('www.' + domain);
        if (site.server.cdnSubdomain.computed) names.push('cdn.' + domain);
        return `sudo certbot certonly --webroot -w ${quote(acmeRoot)} --cert-name ${quote(domain)} ${names.map((name) => `-d ${quote(name)}`).join(' ')} --email ${quote(site.https.letsEncryptEmail.computed)} --agree-tos`;
      }),
    ].join('\n') : '',
    reload: 'sudo nginx -t && sudo systemctl reload nginx',
  };
}

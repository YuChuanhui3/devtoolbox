// Field defaults and presets adapted from DigitalOcean NGINXConfig (MIT).
// See upstream/LICENSE for the copyright and permission notice.
import type { Localized } from '@/i18n/locale';

export type Value = string | number | boolean;
export type Values = Record<string, Value>;
export type Settings = Record<string, Values>;

export interface Field {
  key: string;
  label: Localized;
  defaultValue: Value;
  options?: { value: string | number; label: Localized }[];
  placeholder?: string;
  hint?: Localized;
}

interface Section {
  key: string;
  label: Localized;
  fields: Field[];
}

const field = (key: string, zh: string, en: string, defaultValue: Value, extras?: Partial<Field>): Field =>
  ({ key, label: { zh, en }, defaultValue, ...extras });

const option = (value: string | number, zh = String(value), en = zh) => ({ value, label: { zh, en } });
const options = (...values: (string | number)[]) => values.map((value) => option(value));
const powers = (start: number, length: number) => options(...Array.from({ length }, (_, i) => 2 ** (i + start)));
const logLevels = options('debug', 'info', 'notice', 'warn', 'error', 'crit', 'alert', 'emerg');
const phpServers = [
  ...options('127.0.0.1:9000', '/var/run/php/php-fpm.sock', '/var/run/hhvm/sock', '/var/run/hhvm/hhvm.sock',
    ...['7.0', '7.1', '7.2', '7.3', '7.4', '8.0', '8.1', '8.2'].map((version) => `/var/run/php/php${version}-fpm.sock`)),
  option('custom', '自定义', 'Custom'),
];

export const siteSections: Section[] = [
  { key: 'server', label: { zh: '站点', en: 'Site' }, fields: [
    field('domain', '域名', 'Domain', 'example.com'),
    field('path', '站点目录', 'Site directory', '', { placeholder: '/var/www/example.com' }),
    field('documentRoot', '网站根目录（相对站点目录）', 'Document root (relative to site directory)', '/public'),
    field('listenIpv4', '监听 IPv4', 'Listen IPv4', '*'),
    field('listenIpv6', '监听 IPv6', 'Listen IPv6', '::', { hint: { zh: '留空可关闭 IPv6 监听。', en: 'Leave blank to disable IPv6 listeners.' } }),
    field('wwwSubdomain', '使用 www 子域名', 'Use the www subdomain', false),
    field('cdnSubdomain', '启用 CDN 子域名', 'Enable the CDN subdomain', false),
    field('redirectSubdomains', '重定向其他域名变体', 'Redirect alternate hostnames', true, {
      hint: { zh: 'HTTPS 重定向需要证书覆盖访问的源域名。', en: 'HTTPS redirects require a certificate valid for the original hostname.' },
    }),
  ] },
  { key: 'https', label: 'HTTPS', fields: [
    field('https', '启用 HTTPS', 'Enable HTTPS', true),
    field('forceHttps', '将 HTTP 重定向到 HTTPS', 'Redirect HTTP to HTTPS', true),
    field('http2', '启用 HTTP/2', 'Enable HTTP/2', true),
    field('http3', '启用 HTTP/3', 'Enable HTTP/3', false, {
      hint: { zh: '需要带 HTTP/3 模块的 Nginx 1.25+，并开放 UDP 443。', en: 'Requires Nginx 1.25+ with HTTP/3 support and UDP port 443.' },
    }),
    field('hsts', '启用 HSTS', 'Enable HSTS', true),
    field('hstsSubdomains', 'HSTS 覆盖子域名', 'Include subdomains in HSTS', true),
    field('hstsPreload', '添加 HSTS preload 标记', 'Add the HSTS preload flag', false),
    field('certType', '证书来源', 'Certificate source', 'letsEncrypt', {
      options: [option('letsEncrypt', 'Let’s Encrypt'), option('custom', '自定义证书', 'Custom certificate')],
    }),
    field('letsEncryptEmail', 'Let’s Encrypt 邮箱', 'Let’s Encrypt email', '', { placeholder: 'info@example.com' }),
    field('sslCertificate', '证书路径', 'Certificate path', '', { placeholder: '/etc/nginx/ssl/example.com.crt' }),
    field('sslCertificateKey', '私钥路径', 'Private key path', '', { placeholder: '/etc/nginx/ssl/example.com.key' }),
  ] },
  { key: 'routing', label: { zh: '路由', en: 'Routing' }, fields: [
    field('root', '启用站点根目录', 'Enable document root', true),
    field('index', '默认首页', 'Index file', 'index.php', { options: options('index.html', 'index.php') }),
    field('fallbackHtml', '回退到 index.html', 'Fall back to index.html', false),
    field('fallbackPhp', '回退到 index.php', 'Fall back to index.php', true),
    field('fallbackPhpPath', 'PHP 回退路径前缀', 'PHP fallback path prefix', '/api/'),
    field('legacyPhpRouting', '兼容 PHP PATH_INFO 路由', 'Enable legacy PHP PATH_INFO routing', false),
  ] },
  { key: 'reverseProxy', label: { zh: '反向代理', en: 'Reverse proxy' }, fields: [
    field('reverseProxy', '启用反向代理', 'Enable reverse proxy', false),
    field('path', '代理路径', 'Proxy location', '/'),
    field('proxyPass', '上游地址', 'Upstream URL', 'http://127.0.0.1:3000'),
    field('proxyHostHeader', '上游 Host 请求头', 'Upstream Host header', '$host'),
  ] },
  { key: 'php', label: 'PHP', fields: [
    field('php', '启用 PHP', 'Enable PHP', true),
    field('phpServer', 'PHP-FPM 地址', 'PHP-FPM server', '/var/run/php/php-fpm.sock', { options: phpServers }),
    field('phpServerCustom', '自定义 PHP-FPM 地址', 'Custom PHP-FPM server', 'unix:/var/run/php/php-fpm.sock'),
    field('phpBackupServer', '备用 PHP-FPM 地址', 'Backup PHP-FPM server', '', {
      options: [option('', '禁用', 'Disabled'), ...phpServers],
    }),
    field('phpBackupServerCustom', '自定义备用 PHP-FPM 地址', 'Custom backup PHP-FPM server', 'unix:/var/run/php/php-fpm.sock'),
    ...['WordPress', 'Drupal', 'Magento', 'Joomla'].map((cms) =>
      field(cms[0].toLowerCase() + cms.slice(1) + 'Rules', `${cms} 规则`, `${cms} rules`, false)),
  ] },
  { key: 'python', label: 'Python', fields: [
    field('python', '启用 Python / uWSGI', 'Enable Python / uWSGI', false),
    field('djangoRules', 'Django 静态与媒体目录规则', 'Django static and media rules', false),
  ] },
  { key: 'logging', label: { zh: '日志', en: 'Logging' }, fields: [
    field('accessLogEnabled', '启用站点访问日志', 'Enable site access log', true),
    field('accessLogPath', '访问日志路径', 'Access log path', '/var/log/nginx/access.log'),
    field('accessLogParameters', '访问日志参数', 'Access log parameters', 'buffer=512k flush=1m'),
    field('redirectAccessLog', '记录重定向访问日志', 'Log redirect requests', false),
    field('errorLogEnabled', '启用站点错误日志', 'Enable site error log', true),
    field('errorLogPath', '错误日志路径', 'Error log path', '/var/log/nginx/error.log'),
    field('errorLogLevel', '错误日志级别', 'Error log level', 'warn', { options: [option('none', '关闭', 'None'), ...logLevels] }),
    field('redirectErrorLog', '记录重定向错误日志', 'Log redirect errors', false),
  ] },
  { key: 'restrict', label: { zh: '请求方法', en: 'HTTP methods' }, fields: [
    ...['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'CONNECT', 'OPTIONS', 'TRACE'].map((method) =>
      field(method.toLowerCase() + 'Method', `禁用 ${method}`, `Block ${method}`, false)),
    field('responseCode', '拒绝时的状态码', 'Rejection status code', 405),
  ] },
  { key: 'onion', label: 'Onion', fields: [
    field('onionLocation', 'Onion 地址', 'Onion address', '', { placeholder: 'example.onion' }),
  ] },
];

export const globalSections: Section[] = [
  { key: 'nginx', label: 'Nginx', fields: [
    field('nginxConfigDirectory', '配置目录', 'Configuration directory', '/etc/nginx'),
    field('workerProcesses', 'Worker 进程数', 'Worker processes', 'auto', {
      options: options('auto', ...Array.from({ length: 16 }, (_, i) => String(i + 1))),
    }),
    field('user', '运行用户', 'Runtime user', 'www-data'),
    field('pid', 'PID 文件', 'PID file', '/run/nginx.pid'),
    field('clientMaxBodySize', '请求体上限（MB，0 为不限）', 'Request body limit (MB, 0 for unlimited)', 16),
    field('typesHashMaxSize', 'MIME 哈希上限', 'MIME types hash max size', 2048, { options: powers(6, 8) }),
    field('typesHashBucketSize', 'MIME 哈希桶大小', 'MIME types hash bucket size', 64, { options: powers(4, 10) }),
  ] },
  { key: 'https', label: 'TLS', fields: [
    field('portReuse', '启用 SO_REUSEPORT', 'Enable SO_REUSEPORT', false),
    field('sslProfile', 'Mozilla TLS 配置', 'Mozilla TLS profile', 'intermediate', {
      options: [option('modern', '现代', 'Modern'), option('intermediate', '兼容', 'Intermediate'), option('old', '旧版', 'Old')],
    }),
    field('letsEncryptRoot', 'ACME 验证目录', 'ACME webroot', '/var/www/_letsencrypt/'),
    field('letsEncryptCertRoot', 'Let’s Encrypt 证书目录', 'Let’s Encrypt certificate directory', '/etc/letsencrypt/live/'),
    ...[['Cloudflare', true], ['Google', true], ['OpenDns', true], ['Quad9', false], ['Verisign', false]].flatMap(([name, enabled]) => [
      field(`ocsp${name}`, `${name} DNS 解析器`, `${name} DNS resolver`, enabled),
      field(`ocsp${name}Type`, `${name} 地址类型`, `${name} address family`, 'ipv4', { options: [
        option('ipv4', '仅 IPv4', 'IPv4 only'), option('ipv6', '仅 IPv6', 'IPv6 only'), option('both', 'IPv4 + IPv6'),
      ] }),
    ]),
  ] },
  { key: 'performance', label: { zh: '性能', en: 'Performance' }, fields: [
    field('gzipCompression', '启用 Gzip 压缩', 'Enable Gzip compression', true),
    field('brotliCompression', '启用 Brotli 压缩', 'Enable Brotli compression', false, {
      hint: { zh: '需要已安装并加载 Brotli 模块。', en: 'Requires a loaded Brotli module.' },
    }),
    field('disableHtmlCaching', '禁用 HTML 缓存', 'Disable HTML caching', false),
    field('assetsExpiration', '静态资源缓存时长', 'Asset cache duration', '7d'),
    field('mediaExpiration', '媒体缓存时长', 'Media cache duration', '7d'),
    field('svgExpiration', 'SVG 缓存时长', 'SVG cache duration', '7d'),
    field('fontsExpiration', '字体缓存时长', 'Font cache duration', '7d'),
  ] },
  { key: 'security', label: { zh: '安全', en: 'Security' }, fields: [
    field('referrerPolicy', 'Referrer-Policy', 'Referrer-Policy', 'no-referrer-when-downgrade', {
      options: options('no-referrer', 'no-referrer-when-downgrade', 'origin', 'origin-when-cross-origin',
        'same-origin', 'strict-origin', 'strict-origin-when-cross-origin', 'unsafe-url'),
    }),
    field('contentSecurityPolicy', 'Content-Security-Policy', 'Content-Security-Policy',
      "default-src 'self' http: https: ws: wss: data: blob: 'unsafe-inline'; frame-ancestors 'self';"),
    field('permissionsPolicy', 'Permissions-Policy', 'Permissions-Policy', 'interest-cohort=()'),
    field('serverTokens', '公开 Nginx 版本号', 'Expose the Nginx version', false),
    field('limitReq', '限制登录请求速率', 'Rate-limit login requests', false),
    field('securityTxt', '发布 security.txt', 'Serve security.txt', false),
    field('securityTxtPath', 'security.txt 路径', 'security.txt path', '~/security.txt'),
  ] },
  { key: 'logging', label: { zh: '日志', en: 'Logging' }, fields: [
    field('errorLogEnabled', '启用全局错误日志', 'Enable global error log', false),
    field('errorLogPath', '全局错误日志路径', 'Global error log path', '/var/log/nginx/error.log'),
    field('errorLogLevel', '全局错误日志级别', 'Global error log level', 'warn', { options: logLevels }),
    field('logNotFound', '记录文件未找到错误', 'Log file not found errors', false),
    field('cloudflare', '记录 Cloudflare 请求头', 'Log Cloudflare request headers', false),
    ...[['cfRay', 'CF-Ray', true], ['cfConnectingIp', 'CF-Connecting-IP', true], ['xForwardedFor', 'X-Forwarded-For', false],
      ['xForwardedProto', 'X-Forwarded-Proto', false], ['trueClientIp', 'True-Client-IP', false],
      ['cfIpCountry', 'CF-IPCountry', false], ['cfVisitor', 'CF-Visitor', false], ['cdnLoop', 'CDN-Loop', false]]
      .map(([key, label, enabled]) => field(String(key), String(label), String(label), enabled)),
  ] },
  { key: 'reverseProxy', label: { zh: '代理', en: 'Proxy' }, fields: [
    field('proxyConnectTimeout', '连接超时（秒）', 'Connect timeout (seconds)', 60),
    field('proxySendTimeout', '发送超时（秒）', 'Send timeout (seconds)', 60),
    field('proxyReadTimeout', '读取超时（秒）', 'Read timeout (seconds)', 60),
    field('proxyCoexistenceXForwarded', 'X-Forwarded 请求头', 'X-Forwarded headers', 'passOn', {
      options: [option('passOn', '传递', 'Pass through'), option('remove', '移除', 'Remove')],
    }),
  ] },
  { key: 'python', label: 'Python', fields: [
    field('pythonServer', 'uWSGI 地址', 'uWSGI server', '/tmp/uwsgi.sock'),
  ] },
  { key: 'docker', label: 'Docker', fields: [
    field('dockerfile', '生成 Dockerfile', 'Generate Dockerfile', false),
    field('dockerCompose', '生成 Docker Compose 配置', 'Generate Docker Compose file', false),
  ] },
  { key: 'tools', label: { zh: '文件结构', en: 'File layout' }, fields: [
    field('modularizedStructure', '拆分站点与通用配置', 'Split site and shared configuration', true),
    field('symlinkVhost', '通过 sites-available 软链接启用站点', 'Enable sites with a symlink from sites-available', true),
  ] },
];

export const presets = [
  { key: 'frontend', label: { zh: '静态站点', en: 'Static site' } },
  { key: 'spa', label: { zh: '单页应用', en: 'Single-page app' } },
  { key: 'node', label: 'Node.js' },
  { key: 'php', label: 'PHP' },
  { key: 'django', label: 'Django' },
  ...['WordPress', 'Drupal', 'Magento', 'Joomla'].map((label) => ({ key: label[0].toLowerCase() + label.slice(1), label })),
];

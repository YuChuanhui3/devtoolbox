import { describe, expect, it } from 'vitest';
import { getTool, searchTools, toolPath } from '@/data/tools';
import {
  applyPreset, configurationError, decodeConfiguration, deploymentCommands, encodeConfiguration, generateFiles,
  makeShareLink, newConfiguration, newSite, normalizedDomain, readShareLink, setValue,
} from './model';

const filesFor = (config: ReturnType<typeof newConfiguration>) => generateFiles(config, 'https://example.org/#config');

describe('Nginx config generator', () => {
  it('is searchable as a network tool', () => {
    expect(getTool('nginx-config')?.category).toBe('network');
    expect(searchTools('nginx配置')[0]?.id).toBe('nginx-config');
    expect(toolPath('nginx-config')).toBe('/tools/nginx-config');
  });

  it('preserves multiple sites and global options in the share link', () => {
    const config = newConfiguration();
    const proxy = applyPreset(newSite('app.example.net'), 'node');
    proxy.reverseProxy.proxyPass = 'http://127.0.0.1:5173/';
    config.sites.push(proxy);
    config.global.reverseProxy.proxyReadTimeout = '90';
    const restored = decodeConfiguration(encodeConfiguration(config));
    expect(restored).toEqual(config);
    expect(filesFor(restored)['nginxconfig.io/proxy.conf']).toMatch(/proxy_read_timeout\s+90s;/);
    expect(filesFor(restored)['sites-available/app.example.net.conf']).toMatch(/proxy_pass\s+http:\/\/127\.0\.0\.1:5173\/;/);
  });

  it('round-trips a share link through the online and offline router formats', () => {
    const config = newConfiguration();
    config.sites[0].server.domain = 'app.example.net';
    const online = new URL(makeShareLink(config, 'https://example.org/devtoolbox/tools/nginx-config/?mode=old'));
    expect(online.pathname).toBe('/devtoolbox/tools/nginx-config/');
    expect(online.search).toBe('');
    expect(decodeConfiguration(readShareLink(online)!)).toEqual(config);

    const offline = new URL(makeShareLink(config, 'file:///tmp/DevToolbox.html#/tools/nginx-config'));
    const route = new URL(offline.hash.slice(1), 'https://router.invalid');
    expect(route.pathname).toBe('/tools/nginx-config');
    expect(decodeConfiguration(readShareLink({ ...route, protocol: offline.protocol, search: route.search, hash: route.hash })!)).toEqual(config);
  });

  it('resolves overlapping runtimes and ignores disabled TLS requirements', () => {
    const config = newConfiguration();
    const proxy = setValue(config.sites[0], 'reverseProxy', 'reverseProxy', true);
    config.sites[0] = setValue(proxy, 'https', 'https', false);
    const files = filesFor(config);
    expect(files).not.toHaveProperty('nginxconfig.io/letsencrypt.conf');
    expect(files).not.toHaveProperty('nginxconfig.io/php_fastcgi.conf');
    expect(files['sites-available/example.com.conf']).not.toContain('ssl_certificate');
  });

  it.each(['wordPress', 'magento'])('inlines the %s FastCGI rules in single-file mode', (preset) => {
    const config = newConfiguration();
    config.global.tools.modularizedStructure = false;
    config.global.security.limitReq = true;
    config.sites[0] = applyPreset(config.sites[0], preset);
    const files = filesFor(config);
    expect(Object.keys(files)).toEqual(['nginx.conf', 'nginxconfig.txt']);
    expect(files['nginx.conf']).toContain('fastcgi_pass');
    expect(files['nginx.conf']).not.toContain('nginxconfig.io/');
  });

  it('does not serve PHP files as static content when PHP is disabled', () => {
    const config = newConfiguration();
    config.sites[0].php.php = false;
    const site = filesFor(config)['sites-available/example.com.conf'];
    expect(site).not.toMatch(/index\s+index\.php;/);
    expect(site).toContain('location ~* \\.php(?:/|$)');
  });

  it('keeps per-site Magento backends separate in a modular configuration', () => {
    const config = newConfiguration();
    config.sites = ['shop.example.com', 'store.example.com'].map((domain) =>
      applyPreset(newSite(domain), 'magento'));
    config.sites[0].php.phpServer = '127.0.0.1:9000';
    const files = filesFor(config);
    expect(files['sites-available/shop.example.com.conf']).toMatch(/include\s+nginxconfig\.io\/shop\.example\.com\.magento\.conf;/);
    expect(files['nginxconfig.io/shop.example.com.magento.conf']).toMatch(/fastcgi_pass\s+127\.0\.0\.1:9000;/);
    expect(files['nginxconfig.io/store.example.com.magento.conf']).toMatch(/fastcgi_pass\s+unix:\/var\/run\/php\/php-fpm\.sock;/);
  });

  it('validates file-safe hostnames and rejects duplicate or malformed settings', () => {
    const config = newConfiguration();
    expect(normalizedDomain(newSite('www.例子.com'))).toBe('xn--fsqu00a.com');
    config.sites.push(newSite('www.example.com'));
    expect(configurationError(config)?.en).toMatch(/Overlapping/);
    config.sites[1] = newSite('../outside');
    expect(configurationError(config)?.en).toMatch(/valid domain/);
    config.sites.pop();
    config.global.nginx.clientMaxBodySize = '-1';
    expect(configurationError(config)?.en).toMatch(/Request body limit/);
    expect(() => decodeConfiguration('{"sites":[],"global":{}}')).toThrow();
  });

  it('exports Docker port mappings and covers www and CDN in Certbot commands', () => {
    const config = newConfiguration();
    Object.assign(config.global.docker, { dockerfile: true, dockerCompose: true });
    Object.assign(config.sites[0].server, { wwwSubdomain: true, cdnSubdomain: true });
    config.sites[0].https.http3 = true;
    const files = filesFor(config);
    expect(files.Dockerfile).toContain('sites-enabled');
    expect(files['docker-compose.yaml']).toContain('443:443/udp');
    expect(files['nginx.conf']).toMatch(/user\s+nginx;/);
    expect(files['sites-available/example.com.conf']).toMatch(/listen\s+443 quic;/);
    expect(deploymentCommands(config).certbot).toContain("-d 'example.com' -d 'www.example.com' -d 'cdn.example.com'");
  });
});

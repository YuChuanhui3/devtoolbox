import { scoreEnvironment } from './env-risk';
import { detectFonts } from './font-detect';

function read<T>(fn: () => T) {
  try {
    return fn();
  } catch {
    return undefined;
  }
}

export function collectEnvironment() {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const report = scoreEnvironment({
    ...detectFonts(),
    timezone: read(() => Intl.DateTimeFormat().resolvedOptions().timeZone),
    languages: read(() => nav.languages),
    ua: read(() => nav.userAgent),
    platform: read(() => nav.userAgentData?.platform),
    locale: read(() => new Intl.NumberFormat().resolvedOptions().locale),
    offset: new Date().getTimezoneOffset(),
  });
  const automation = [
    nav.webdriver && 'webdriver',
    '__playwright' in window && '__playwright',
    '__nightmare' in window && '__nightmare',
    window.outerHeight === 0 && 'outerHeight = 0',
    read(() => nav.plugins.length === 0) && 'plugins = 0',
  ].filter(Boolean);
  return { ...report, automation, collectedAt: new Date().toISOString() };
}

export function localCandidates(signal: AbortSignal): Promise<string[] | null> {
  return new Promise((resolve) => {
    if (signal.aborted || typeof RTCPeerConnection === 'undefined') return resolve(null);
    const addresses = new Set<string>();
    let pc: RTCPeerConnection | undefined;
    const timer = setTimeout(() => finish([...addresses]), 5000);
    const cancel = () => finish(null);
    function finish(result: string[] | null) {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      if (pc) {
        pc.onicecandidate = null;
        pc.close();
        pc = undefined;
      }
      resolve(result);
    }
    signal.addEventListener('abort', cancel);
    try {
      const peer = (pc = new RTCPeerConnection({ iceServers: [] }));
      peer.onicecandidate = ({ candidate }) => {
        if (!candidate) return finish([...addresses]);
        const host = candidate.address || candidate.candidate.split(/\s+/)[4];
        if (host) addresses.add(host.endsWith('.local') ? 'mDNS' : host);
      };
      peer.createDataChannel('');
      peer
        .createOffer()
        .then((offer) => pc?.setLocalDescription(offer))
        .catch(cancel);
    } catch {
      cancel();
    }
  });
}

export async function checkDns(signal: AbortSignal) {
  const start = performance.now();
  const response = await fetch('https://cloudflare-dns.com/dns-query?name=example.com&type=A', {
    signal,
    headers: { Accept: 'application/dns-json' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
  });
  if (!response.ok) throw Error();
  const data = await response.json();
  if (data.Status !== 0 || !Array.isArray(data.Answer)) throw Error();
  const records = data.Answer.filter((a: { type: number }) => a.type === 1).map(
    (a: { data: string }) => a.data,
  );
  if (!records.length) throw Error();
  return Math.round(performance.now() - start) + ' ms · ' + records.join(', ');
}

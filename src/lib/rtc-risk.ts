import { expandIpv6, ipv4ToNumber, isValidIpv4, isValidIp } from './ip';

function canonical(ip: string) {
  if (isValidIpv4(ip)) return ip.split('.').map(Number).join('.');
  return expandIpv6(ip)?.join(':') ?? null;
}
export function publicCandidate(ip: string) {
  if (!isValidIp(ip)) return false;
  if (isValidIpv4(ip)) {
    const n = ipv4ToNumber(ip);
    // Exclude non-global ranges, documentation, multicast and local interfaces.
    return !([
      [0,8], [0x0a000000,8], [0x64400000,10], [0x7f000000,8], [0xa9fe0000,16],
      [0xac100000,12], [0xc0a80000,16], [0xc0000000,24], [0xc0000200,24],
      [0xc0586300,24], [0xc6120000,15], [0xc6336400,24], [0xcb007100,24],
      [0xe0000000,3],
    ] as const).some(([base, prefix]) => Math.floor(n / 2 ** (32 - prefix)) === Math.floor(base / 2 ** (32 - prefix)));
  }
  const words = expandIpv6(ip)!;
  // Global unicast only; exclude documentation and benchmark ranges.
  const first = parseInt(words[0], 16), second = parseInt(words[1], 16);
  return first >= 0x2000 && first <= 0x3fff
    && !(first === 0x2001 && (second <= 0x1ff || second === 0xdb8))
    && !(first === 0x3fff && second <= 0x0fff);
}
export function compareRtc(candidates: readonly string[], egress: string) {
  const normalized = canonical(egress.trim());
  const global = candidates.filter(publicCandidate);
  if (!normalized) return { state: 'unknown' as const, exposed: [] as string[] };
  const sameFamily = global.filter((ip) => isValidIpv4(ip) === isValidIpv4(egress.trim()));
  const exposed = sameFamily.filter((ip) => canonical(ip) !== normalized);
  return { state: exposed.length ? 'mismatch' as const : sameFamily.length ? 'match' as const : 'unknown' as const, exposed };
}

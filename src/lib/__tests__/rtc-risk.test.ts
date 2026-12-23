import { expect, it } from 'vitest';
import { publicCandidate, compareRtc } from '../rtc-risk';
it.each(['mDNS','192.168.1.2','10.0.0.1','127.0.0.1','100.64.2.3','198.51.100.1','203.0.113.1','2001:db8::1','::1','fe80::1','fd00::1'])('does not flag non-global candidate %s', (ip) => {
  expect(publicCandidate(ip)).toBe(false);
});
it('compares normalized addresses without calling a network service', () => {
  expect(compareRtc(['8.8.8.8','192.168.1.1'], '8.8.8.8').state).toBe('match');
  expect(compareRtc(['8.8.8.8'], '1.1.1.1')).toEqual({ state: 'mismatch', exposed: ['8.8.8.8'] });
  expect(compareRtc(['mDNS'], '1.1.1.1').state).toBe('unknown');
  expect(compareRtc(['2606:4700:4700::1111'], '1.1.1.1').state).toBe('unknown');
  expect(compareRtc(['2606:4700:4700::1111'], '2606:4700:4700:0:0:0:0:1111').state).toBe('match');
});

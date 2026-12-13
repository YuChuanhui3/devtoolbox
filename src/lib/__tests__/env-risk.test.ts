import { afterEach, describe, expect, it, vi } from 'vitest';
import { riskLevel, scoreEnvironment, weights } from '../env-risk';
import { localCandidates } from '../env-collect';

describe('environment score', () => {
  it('sums to 100 with all nine matches', () => {
    expect(Object.values(weights).reduce<number>((a, b) => a + b, 0)).toBe(100);
    const report = scoreEnvironment({
      timezone: 'Asia/Shanghai',
      languages: ['en', 'zh-Hans'],
      fonts: ['SimSun'],
      ua: 'QQBrowser',
      platform: 'Huawei',
      locale: 'zh-CN',
      offset: -480,
      emoji: [72, 74],
    });
    expect(report.total).toBe(100);
    expect(report.signals).toHaveLength(9);
  });
  it.each([
    [0, 'low'],
    [30, 'low'],
    [31, 'medium'],
    [60, 'medium'],
    [61, 'high'],
    [100, 'high'],
  ] as const)('classifies %i', (n, level) => expect(riskLevel(n)).toBe(level));
  it('does not normalize absent signals', () => {
    const report = scoreEnvironment({});
    expect(report.total).toBe(0);
    expect(report.signals.every((s) => !s.available && !s.hit && !s.score)).toBe(true);
  });
  it('scores observed settings independently of OS', () => {
    expect(
      scoreEnvironment({
        timezone: 'Asia/Harbin',
        languages: ['zh-CN'],
        fonts: ['Microsoft YaHei'],
        ua: 'Chrome Windows',
        offset: -480,
        locale: 'zh-CN',
      }).total,
    ).toBe(82);
    expect(
      scoreEnvironment({
        timezone: 'America/New_York',
        languages: ['en-US', 'zh-TW'],
        ua: 'Safari',
        offset: 300,
        locale: 'en-US',
        emoji: [72, 72],
      }).total,
    ).toBe(0);
  });
});

describe('local candidate lifecycle', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it.each(['timeout', 'abort', 'complete'])('closes on %s', async (mode) => {
    vi.useFakeTimers();
    const close = vi.fn();
    const peer = {
      close,
      createOffer: async () => ({}),
      createDataChannel: vi.fn(),
      setLocalDescription: vi.fn(),
      onicecandidate: vi.fn(),
    };
    vi.stubGlobal(
      'RTCPeerConnection',
      class {
        constructor(config: unknown) {
          expect(config).toEqual({ iceServers: [] });
          Object.assign(this, peer);
          return peer;
        }
      },
    );
    const controller = new AbortController();
    const result = localCandidates(controller.signal);
    peer.onicecandidate({ candidate: { address: 'random.local' } });
    peer.onicecandidate({ candidate: { candidate: 'candidate:1 1 udp 1 2001:db8::1 100 typ host' } });
    if (mode === 'timeout') vi.advanceTimersByTime(5000);
    else if (mode === 'abort') controller.abort();
    else peer.onicecandidate({ candidate: null });
    expect(await result).toEqual(mode === 'abort' ? null : ['mDNS', '2001:db8::1']);
    expect(close).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });
});

import { afterEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider } from '@/i18n/I18nProvider';
import { ToastProvider } from '@/components/ui/Toast';
import { useAppStore } from '@/store/appStore';
import RiskPanel from './RiskPanel';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it('runs offline until DNS is explicitly requested and never sends the report', async () => {
  useAppStore.setState({ locale: 'zh' });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const fetch = vi
    .fn()
    .mockResolvedValue({
      ok: true,
      json: async () => ({ Status: 0, Answer: [{ type: 1, data: '192.0.2.1' }] }),
    });
  vi.stubGlobal('fetch', fetch);
  const { container } = render(
    <I18nProvider>
      <ToastProvider>
        <RiskPanel active />
      </ToastProvider>
    </I18nProvider>,
  );
  expect(container.querySelectorAll('details')).toHaveLength(9);
  fireEvent.click(screen.getByText('重新检测'));
  await screen.findByText('不可用', { selector: 'p' });
  expect(fetch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('测试 DNS'));
  await screen.findByText(/192\.0\.2\.1/);
  expect(fetch).toHaveBeenCalledOnce();
  expect(fetch.mock.calls[0][0]).toBe('https://cloudflare-dns.com/dns-query?name=example.com&type=A');
  expect(fetch.mock.calls[0][1].body).toBeUndefined();
});

import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { compareTextAligned, syncDiffUnit } from '@/lib/diff';
import { useAppStore } from '@/store/appStore';
import { DiffViewer } from './DiffViewer';

const options = { ignoreWhitespace: false, compareAsJson: false };

test('selects the only difference immediately and disables both navigation buttons', () => {
  useAppStore.setState({ locale: 'zh' });
  render(
    <I18nProvider>
      <DiffViewer result={compareTextAligned('old\nanchor', 'new\nanchor', options)} granularity="line" stale={false} />
    </I18nProvider>,
  );
  expect(screen.getByRole('status')).toHaveTextContent('第 1 / 1 处');
  expect(screen.getByRole('button', { name: '上一处差异' })).toBeDisabled();
  expect(screen.getByRole('button', { name: '下一处差异' })).toBeDisabled();
  expect(screen.getByRole('region').querySelectorAll('[data-diff-active]')).toHaveLength(1);
});

test('navigates between words on the same line and syncs the selection in either direction', () => {
  useAppStore.setState({ locale: 'zh' });
  const left = 'old fox and cat';
  const right = 'new fox and dog';
  const onSync = vi.fn((unit: Parameters<typeof syncDiffUnit>[2], target: Parameters<typeof syncDiffUnit>[3]) =>
    syncDiffUnit(left, right, unit, target),
  );
  render(
    <I18nProvider>
      <DiffViewer result={compareTextAligned(left, right, options)} granularity="word" stale={false} onSync={onSync} />
    </I18nProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: '下一处差异' }));
  expect(screen.getByRole('status')).toHaveTextContent('第 2 / 2 处');
  fireEvent.click(screen.getByRole('button', { name: '同步到左侧' }));
  expect(onSync).toHaveLastReturnedWith('old fox and dog');
  fireEvent.click(screen.getByRole('button', { name: '上一处差异' }));
  fireEvent.click(screen.getByRole('button', { name: '同步到右侧' }));
  expect(onSync).toHaveLastReturnedWith('old fox and dog');
});

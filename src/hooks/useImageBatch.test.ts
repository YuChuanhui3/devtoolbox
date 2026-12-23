import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useImageBatch } from './useImageBatch';
import type { CompressOutcome } from '@/lib/image';

vi.mock('@/components/ui/Toast', () => ({ useToast: () => ({ info: vi.fn(), success: vi.fn(), error: vi.fn() }) }));
vi.mock('@/i18n/I18nProvider', () => ({ useI18n: () => ({ t: (value: { en: string }) => value.en }) }));
vi.mock('@/lib/image', async (original) => ({ ...await original<object>(), loadImage: vi.fn(async () => ({ width: 1, height: 1 })) }));
afterEach(() => vi.unstubAllGlobals());

describe('batch cancellation', () => {
  it('rejects duplicate starts and prevents late results after clear', async () => {
    const createObjectURL = vi.fn();
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL: vi.fn() });
    let finish!: (result: CompressOutcome) => void;
    const handler = vi.fn(() => new Promise<CompressOutcome>((resolve) => { finish = resolve; }));
    const clearSources = vi.fn();
    const { result } = renderHook(() => useImageBatch({
      items: [{ id: 'a', file: new File(['a'], 'a.png'), url: 'blob:a' }],
      setError: vi.fn(), removeSource: vi.fn(), clearSources, resultFilename: (name) => name,
    }));
    let pending!: Promise<void>;
    await act(async () => {
      pending = result.current.processAll(handler, { success: 'done' });
      await result.current.processAll(handler, { success: 'done' });
    });
    expect(handler).toHaveBeenCalledTimes(1);
    act(() => result.current.clearAll());
    await act(async () => {
      finish({ blob: new Blob(['result']), width: 1, height: 1, mime: 'image/png' });
      await pending;
    });
    expect(result.current.results).toEqual({});
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(clearSources).toHaveBeenCalledOnce();
    expect(result.current.isProcessing).toBe(false);
  });
});

it.each(['cancel', 'clearAll', 'unmount'] as const)('%s aborts active work and skips queued files', async action => {
  const setError = vi.fn();
  const { result, unmount } = renderHook(() => useImageBatch({
    items: ['a', 'b'].map(id => ({ id, file: new File([id], id + '.png'), url: 'blob:' + id })),
    setError, removeSource: vi.fn(), clearSources: vi.fn(), resultFilename: name => name,
  }));
  const handler = vi.fn((_file: File, _bitmap: unknown, signal: AbortSignal) =>
    new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))),
  );
  let pending!: Promise<void>;
  await act(async () => { pending = result.current.processAll(handler, { success: 'done' }); });
  act(() => action === 'unmount' ? unmount() : result.current[action]());
  expect(handler).toHaveBeenCalledOnce();
  expect(handler.mock.calls[0][2].aborted).toBe(true);
  await act(async () => { await pending; });
  expect(handler).toHaveBeenCalledOnce();
  expect(setError.mock.calls).toEqual([[null]]);
});

import { describe, expect, it, vi } from 'vitest';
import { runWorker } from './convert-raster';

function setup() {
  const worker = { terminate: vi.fn(), postMessage: vi.fn() } as unknown as Worker;
  const controller = new AbortController();
  const source = new ArrayBuffer(8);
  const result = runWorker(worker, { target: 'image/gif', source }, controller.signal);
  return { worker, controller, source, result };
}

describe('raster worker lifecycle', () => {
  it('transfers input and closes the worker on success', async () => {
    const { worker, source, result } = setup();
    expect(worker.postMessage).toHaveBeenCalledWith({ target: 'image/gif', source }, [source]);
    const bytes = new Uint8Array([1, 2]);
    worker.onmessage!(new MessageEvent('message', { data: { bytes } }));
    expect(await result).toBe(bytes);
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it('terminates an in-flight encoder without waiting for its response', async () => {
    const { worker, controller, result } = setup();
    controller.abort();
    await expect(result).rejects.toMatchObject({ name: 'AbortError' });
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it('reports codec errors and releases the worker', async () => {
    const { worker, result } = setup();
    worker.onmessage!(new MessageEvent('message', { data: { error: 'GIF bounds' } }));
    await expect(result).rejects.toThrow('GIF bounds');
    expect(worker.terminate).toHaveBeenCalledOnce();
  });
});

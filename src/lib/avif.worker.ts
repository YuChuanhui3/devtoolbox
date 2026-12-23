import { avif } from './avif';

self.onmessage = async ({ data }) => {
  try {
    const bytes = await avif(data.source, data.quality);
    self.postMessage({ bytes }, { transfer: [bytes.buffer] });
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};

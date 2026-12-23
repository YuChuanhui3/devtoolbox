import { encodeRaster, sendResult } from './raster-job';

self.onmessage = ({ data }) => {
  try {
    sendResult(encodeRaster(data));
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};

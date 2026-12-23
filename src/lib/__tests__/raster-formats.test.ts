import { expect, it } from 'vitest';
import { encodeBmp, encodeTiff } from '../raster-formats';
const image = { width: 1, height: 2, data: new Uint8ClampedArray([255,0,0,255, 0,0,255,0]) };
it('writes bottom-up BMP rows with BGR channels, padding and alpha flattening', () => {
  const bytes = encodeBmp(image), v = new DataView(bytes.buffer);
  expect(v.getUint32(2,true)).toBe(bytes.length);
  expect(Array.from(bytes.slice(54))).toEqual([255,255,255,0, 0,0,255,0]);
  expect(Array.from(encodeBmp(image, '#000000').slice(54,57))).toEqual([0,0,0]);
});
it('writes a TIFF IFD with RGBA strip data and explicit unassociated alpha', () => {
  const bytes = encodeTiff(image), v = new DataView(bytes.buffer);
  expect(Array.from(bytes.slice(0,4))).toEqual([73,73,42,0]);
  const count = v.getUint16(8,true), tags = new Map<number, number>();
  for(let i=0;i<count;i++) tags.set(v.getUint16(10+i*12,true),v.getUint32(18+i*12,true));
  expect(tags.get(256)).toBe(1); expect(tags.get(257)).toBe(2); expect(tags.get(338)).toBe(2);
  expect(bytes.slice(tags.get(273)!)).toEqual(new Uint8Array(image.data));
});
it('rejects invalid dimensions before allocation', () => {
  expect(()=>encodeBmp({...image,width:0})).toThrow();
  expect(()=>encodeTiff({...image,height:50000001})).toThrow();
});

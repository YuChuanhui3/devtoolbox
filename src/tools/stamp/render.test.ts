import { createCanvas } from '@napi-rs/canvas';
import { describe, expect, it } from 'vitest';
import { presets } from './presets';
import { drawStamp, type Stamp } from './render';

const size = 240;

function render(stamp: Stamp) {
  const canvas = createCanvas(size, size);
  const context = canvas.getContext('2d');
  drawStamp(context as unknown as CanvasRenderingContext2D, stamp, size);
  return context;
}

function hasInk(pixels: ImageData['data']) {
  return pixels.some((value, index) => index % 4 === 3 && value > 0);
}

describe('custom seal templates', () => {
  it('includes every requested template as a separately selectable preset', () => {
    expect(presets.map(({ name }) => name.zh)).toEqual([
      '圆形印章', '公章印章', '分公司公章', '合同专用章', '业务专用章',
      '椭圆印章', '发票专用章', '报关专用章', '收费专用章', '现金收讫', '财务章',
      '法人私章', '菱形章', '扁名章', '执业章', '造价章', '认证章', '骑缝章', '指纹章',
      '英文章', '藏文章', '香港章', '维文章', '条形章',
      '质检小圆章', '质检小圆章2', '质检大圆章', '质检方形章', '作废小圆章', '作废方形章',
      '出货专用章', '受控文件章', '受控文件章2', '日期圆章', '试制文件章', '检验椭圆章',
    ]);
    expect(new Set(presets.map(({ id }) => id)).size).toBe(presets.length);
  });

  it.each(presets.map((preset) => [preset.name.zh, preset] as const))('%s renders ink on a transparent background', (_, preset) => {
    const context = render(preset.create('zh'));
    expect(hasInk(context.getImageData(0, 0, size, size).data)).toBe(true);
    expect(context.getImageData(0, 0, 1, 1).data[3]).toBe(0);
  });

  it('renders complementary left and right portions of the same seam seal', () => {
    const stamp = presets.find(({ id }) => id === 'seam')!.create('zh');
    const full = render(stamp);
    const left = render({ ...stamp, seam: 'left' });
    const right = render({ ...stamp, seam: 'right' });
    const pixels = (ctx: typeof full, offset: number) => ctx.getImageData(offset, 0, size / 2, size).data;
    expect(pixels(left, 0)).toEqual(pixels(full, 0));
    expect(pixels(right, size / 2)).toEqual(pixels(full, size / 2));
    expect(hasInk(pixels(left, size / 2))).toBe(false);
    expect(hasInk(pixels(right, 0))).toBe(false);
  });
});

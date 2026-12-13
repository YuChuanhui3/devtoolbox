// Warp the alpha mask, leaving the baseline, advance and paper untouched.
// Work at a stable resolution so previews and print share the same stroke field.
export function strokePainter(context: CanvasRenderingContext2D, size: number, strength: number) {
  const tile = document.createElement('canvas');
  const brush = tile.getContext('2d', { willReadFrequently: true })!;
  const density = Math.min(6, 112 / size);
  const em = density * size;
  const amplitude = Math.sqrt(strength / 100) * em * .067;
  return (text: string, x: number, y: number, phase: number) => {
    const width = Math.ceil((context.measureText(text).width + size) * density);
    const height = Math.ceil(2 * em);
    if (width > 2048) return context.fillText(text, x, y);
    if (tile.width < width || tile.height !== height) {
      tile.width = width;
      tile.height = height;
    }
    brush.setTransform(1, 0, 0, 1, 0, 0);
    brush.clearRect(0, 0, width, height);
    brush.setTransform(density, 0, 0, density, em * .4, em * 1.25);
    brush.font = context.font;
    brush.fillStyle = context.fillStyle;
    brush.fillText(text, 0, 0);
    const src = brush.getImageData(0, 0, width, height).data;
    const out = brush.createImageData(width, height);
    const dx = Array.from({ length: height }, (_, j) =>
      amplitude * (.65 * Math.sin(j * 9 / em + phase) + .35 * Math.cos(j * 23 / em - phase)));
    for (let i = 0; i < width; i++) {
      const dy = amplitude * (.6 * Math.cos(i * 11 / em - phase) + .4 * Math.sin(i * 19 / em + phase));
      for (let j = 0; j < height; j++) {
        const u = Math.round(i + dx[j]);
        const v = Math.round(j + dy);
        if (u < 0 || u >= width || v < 0 || v >= height) continue;
        const from = (v * width + u) * 4;
        if (!src[from + 3]) continue;
        const to = (j * width + i) * 4;
        for (let c = 0; c < 4; c++) out.data[to + c] = src[from + c];
      }
    }
    brush.putImageData(out, 0, 0);
    context.drawImage(tile, 0, 0, width, height, x - size * .4, y - size * 1.25, width / density, height / density);
  };
}

const pairs = Array.from('日目天夫人入土士木本大太己已白自在再的地他她我找春秦记纪事亊今令风凤有右点占凉谅水永面而慢漫桥娇上止灯打盏盖亮高起赶来未写与字宇笔毛中申国园学觉生牛时村问间明朋书丰心必手毛末未清情见贝开井后石子了下卞年午山出大犬月用小少前剪话活江汪好如');
export function mistake(text: string, phase: number) {
  if (/^[a-zA-Z0-9]$/.test(text)) {
    const first = /[a-z]/.test(text) ? 97 : /[A-Z]/.test(text) ? 65 : 48;
    return String.fromCharCode(first + (text.charCodeAt(0) - first + 1) % (first === 48 ? 10 : 26));
  }
  const index = pairs.indexOf(text);
  if (index >= 0 && pairs[index ^ 1]) return pairs[index ^ 1];
  const choices = '之也是我有你远来着而为成时候';
  const i = (text.codePointAt(0)! + Math.floor(phase * 13)) % choices.length;
  return choices[i] === text ? choices[(i + 1) % choices.length] : choices[i];
}

export function strikePath(x: number, y: number, s: number, phase = 0) {
  const p = (a: number, b: number) => `${x + a * s} ${y - (b + Math.sin(phase + a * 3) * .055) * s}`;
  switch (Math.floor(phase * 8) % 3) {
    case 0: return `M${p(.04,.02)} Q${p(.6,.48)} ${p(.99,.84)} M${p(.07,.81)} Q${p(.54,.34)} ${p(.97,.02)}`;
    case 1: return `M${p(0,.35)} Q${p(.65,.38)} ${p(1,.53)} Q${p(.86,.7)} ${p(.03,.49)} L${p(.98,.28)}`;
    default: return `M${p(.08,.18)} C${p(1,1.8)} ${p(1.42,-.34)} ${p(.29,.1)} S${p(.57,1.3)} ${p(.96,.44)} L${p(.03,.25)}`;
  }
}

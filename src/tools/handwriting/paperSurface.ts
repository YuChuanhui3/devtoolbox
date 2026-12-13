// Procedural stock: broad undulations, small ridges and fibre grain. Cache the
// unscaled sheet so moving a typography slider never regenerates the texture.
const surfaces = new Map<number, HTMLCanvasElement>();

export function paperSurface(style: number) {
  const cached = surfaces.get(style);
  if (cached) return cached;
  const tile = document.createElement('canvas');
  tile.width = 840;
  tile.height = 1188;
  const c = tile.getContext('2d')!;
  let seed = style * 7831;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const crinkle = style > 3;
  c.fillStyle = ['#fff', '#f9fbfd', '#efefef', '#f3f3f3'][style] ?? '#fcfcfc';
  c.fillRect(0, 0, 840, 1188);
  const count = crinkle ? 1100 : 180;
  for (let i = 0; i < count; i++) {
    const x = rand() * 980 - 70;
    const y = rand() * 1350 - 80;
    const length = crinkle ? 12 + rand() ** 2 * 92 : 35 + rand() * 220;
    const width = length * (.06 + rand() * (crinkle ? .23 : .36));
    const angle = style === 3 ? -1.25 + rand() * .3 : rand() * Math.PI;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    const shade = c.createLinearGradient(0, -width, 0, width);
    const depth = (crinkle ? .065 : style === 2 ? .017 : .032) * rand();
    shade.addColorStop(0, 'rgba(255,255,255,0)');
    shade.addColorStop(.47, `rgba(255,255,255,${depth * 5})`);
    shade.addColorStop(.54, `rgba(24,26,32,${depth})`);
    shade.addColorStop(1, 'rgba(24,26,32,0)');
    c.fillStyle = shade;
    c.beginPath();
    c.moveTo(-length, 0);
    c.quadraticCurveTo(-length * .5, -width * .2, length * (rand() - .5), -width);
    c.quadraticCurveTo(length * .45, -width * rand(), length, 0);
    c.quadraticCurveTo(length * .5, width * .65, length * (rand() - .5), width);
    c.fill();
    c.restore();
  }
  // Diffuse the large shadows before laying down the fine grain.
  const soft = document.createElement('canvas');
  const ratio = crinkle ? 3 : 9;
  soft.width = Math.round(tile.width / ratio);
  soft.height = Math.round(tile.height / ratio);
  const ctx = soft.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(tile, 0, 0, soft.width, soft.height);
  c.globalAlpha = crinkle ? .80 : .97;
  c.drawImage(soft, 0, 0, tile.width, tile.height);
  c.globalAlpha = 1;
  const pixels = c.getImageData(0, 0, 840, 1188);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const delta = (rand() + rand() - 1) * 4;
    for (let channel = 0; channel < 3; channel++) pixels.data[i + channel] += delta;
  }
  c.putImageData(pixels, 0, 0);
  surfaces.set(style, tile);
  return tile;
}

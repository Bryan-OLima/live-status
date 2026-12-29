// Recorta as folhas de sprites (fundo verde-limão) em PNGs transparentes individuais.
// Uso: npm run icons
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'design', 'icons');
const OUT = path.join(ROOT, 'public', 'icons');

const SHEETS = [
  {
    file: 'sheet-geral.png', cols: 4, rows: 3,
    names: ['caveira', 'espada', 'trofeu', 'coracao', 'alvo', 'ampulheta',
            'controle', 'calendario', 'estrela', 'bandeira', 'dado', 'moeda'],
  },
  {
    file: 'sheet-plataformas.png', cols: 4, rows: 2,
    names: ['pc', 'switch-oled', 'switch-2', 'ps4', 'xbox-one', 'ps2', 'browser', 'recomp'],
  },
];

// Pixel de fundo (verde dominante). Retorna alfa 0..255 (0 = fundo).
function alphaFor(r, g, b) {
  const spill = g - Math.max(r, b);
  if (spill > 90) return 0;
  if (spill > 40) return Math.round(255 * (1 - (spill - 40) / 50));
  return 255;
}

fs.mkdirSync(OUT, { recursive: true });

for (const sheet of SHEETS) {
  const png = PNG.sync.read(fs.readFileSync(path.join(SRC, sheet.file)));
  const { width: W, height: H, data } = png;

  // 1) chroma key + despill
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const a = alphaFor(r, g, b);
    data[i + 3] = a;
    if (a > 0 && g > Math.max(r, b)) data[i + 1] = Math.max(r, b); // remove halo verde
  }

  // 2) divide em células e recorta pelo bounding box do conteúdo
  const cw = W / sheet.cols, ch = H / sheet.rows;
  sheet.names.forEach((name, idx) => {
    const cx = Math.floor((idx % sheet.cols) * cw), cy = Math.floor(Math.floor(idx / sheet.cols) * ch);
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    for (let y = cy; y < cy + ch; y++) for (let x = cx; x < cx + cw; x++) {
      if (data[(y * W + x) * 4 + 3] > 40) {
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    if (x1 < 0) { console.warn(`! célula vazia: ${name}`); return; }
    const pad = 2;
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
    x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
    const out = new PNG({ width: x1 - x0 + 1, height: y1 - y0 + 1 });
    PNG.bitblt(png, out, x0, y0, out.width, out.height, 0, 0);
    fs.writeFileSync(path.join(OUT, `${name}.png`), PNG.sync.write(out));
    console.log(`✓ ${name}.png (${out.width}x${out.height})`);
  });
}

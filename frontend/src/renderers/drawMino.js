import { PIECE_PATTERNS, drawPattern } from './patterns.js';

// Desenha 1 bloco (mino) no estilo do tema. Usado pelo tabuleiro e pelas prévias (fila/hold).
// options.alpha: transparência; options.patterns: desenha o padrão de daltonismo (RF14).
export function drawMino(ctx, px, py, size, type, theme, { alpha = 1, patterns = false } = {}) {
  const color = theme.pieces[type];
  const inset = Math.max(1, size * 0.06);
  const x = px + inset;
  const y = py + inset;
  const s = size - inset * 2;

  ctx.save();
  ctx.globalAlpha = alpha;
  if (theme.minoStyle === 'cyber') drawCyber(ctx, x, y, s, color, size);
  else if (theme.minoStyle === 'flat') drawFlat(ctx, x, y, s, color);
  else drawNeon(ctx, x, y, s, color, size);
  ctx.restore();

  if (patterns) {
    ctx.save();
    ctx.globalAlpha = alpha;
    drawPattern(ctx, PIECE_PATTERNS[type], x, y, s, theme.patternInk);
    ctx.restore();
  }
}

// Neon Dark: centro luminescente -> borda escura, contorno com glow.
function drawNeon(ctx, x, y, s, color, size) {
  const gradient = ctx.createRadialGradient(x + s / 2, y + s / 2, s * 0.05, x + s / 2, y + s / 2, s * 0.75);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, '#05050a');
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, s, s);

  ctx.shadowColor = color;
  ctx.shadowBlur = size * 0.35;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, size * 0.06);
  ctx.strokeRect(x, y, s, s);
}

// Cyber: sólido com gradiente diagonal, chanfro claro em cima/esquerda e linhas de scan.
function drawCyber(ctx, x, y, s, color, size) {
  const gradient = ctx.createLinearGradient(x, y, x + s, y + s);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, shade(color, -0.45));
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, s, s);

  const bevel = Math.max(1, size * 0.1);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(x, y, s, bevel);
  ctx.fillRect(x, y, bevel, s);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.fillRect(x, y + s - bevel, s, bevel);
  ctx.fillRect(x + s - bevel, y, bevel, s);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  for (let line = y + bevel * 2; line < y + s - bevel; line += Math.max(3, size * 0.15)) {
    ctx.fillRect(x + bevel, line, s - bevel * 2, 1);
  }
}

// Minimal: cor chapada com cantos arredondados.
function drawFlat(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, s, s, s * 0.18);
  ctx.fill();
}

// Clareia (amount > 0) ou escurece (amount < 0) uma cor #rrggbb.
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const channel = (shift) => {
    const value = (n >> shift) & 255;
    const target = amount < 0 ? 0 : 255;
    return Math.round(value + (target - value) * Math.abs(amount));
  };
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

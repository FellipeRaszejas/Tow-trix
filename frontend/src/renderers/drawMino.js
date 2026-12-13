// Desenha 1 bloco (mino) no estilo neon: bordas escuras, centro luminescente e contorno colorido.
// Usado pelo tabuleiro e pela prévia da próxima peça.
export function drawMino(ctx, px, py, size, color, alpha = 1) {
  const inset = Math.max(1, size * 0.06);
  const x = px + inset;
  const y = py + inset;
  const s = size - inset * 2;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Centro luminescente -> borda escura
  const gradient = ctx.createRadialGradient(x + s / 2, y + s / 2, s * 0.05, x + s / 2, y + s / 2, s * 0.75);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, '#05050a');
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, s, s);

  // Contorno com glow
  ctx.shadowColor = color;
  ctx.shadowBlur = size * 0.35;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, size * 0.06);
  ctx.strokeRect(x, y, s, s);

  ctx.restore();
}

// Padrões geométricos por peça para daltonismo (RF14): cada peça é reconhecível pela forma,
// sem depender só da cor. Formas bem diferentes entre si, simples de ler em blocos pequenos.
export const PIECE_PATTERNS = Object.freeze({
  I: 'stripes', // 2 linhas horizontais
  O: 'dot', // círculo cheio
  T: 'triangle', // triângulo para cima
  S: 'slash', // diagonal /
  Z: 'backslash', // diagonal \
  J: 'square', // quadrado vazado
  L: 'plus', // sinal de +
});

// Desenha o padrão dentro do retângulo (x, y, s). O traço escala com o tamanho do bloco.
export function drawPattern(ctx, pattern, x, y, s, ink) {
  const c = s / 2;
  const r = s * 0.22;
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = Math.max(1.5, s * 0.1);
  ctx.lineCap = 'round';
  ctx.beginPath();

  switch (pattern) {
    case 'stripes':
      ctx.moveTo(x + s * 0.25, y + s * 0.38);
      ctx.lineTo(x + s * 0.75, y + s * 0.38);
      ctx.moveTo(x + s * 0.25, y + s * 0.62);
      ctx.lineTo(x + s * 0.75, y + s * 0.62);
      ctx.stroke();
      break;
    case 'dot':
      ctx.arc(x + c, y + c, r * 0.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'triangle':
      ctx.moveTo(x + c, y + c - r);
      ctx.lineTo(x + c + r, y + c + r * 0.8);
      ctx.lineTo(x + c - r, y + c + r * 0.8);
      ctx.closePath();
      ctx.fill();
      break;
    case 'slash':
      ctx.moveTo(x + s * 0.28, y + s * 0.72);
      ctx.lineTo(x + s * 0.72, y + s * 0.28);
      ctx.stroke();
      break;
    case 'backslash':
      ctx.moveTo(x + s * 0.28, y + s * 0.28);
      ctx.lineTo(x + s * 0.72, y + s * 0.72);
      ctx.stroke();
      break;
    case 'square':
      ctx.strokeRect(x + c - r, y + c - r, r * 2, r * 2);
      break;
    case 'plus':
      ctx.moveTo(x + c, y + c - r);
      ctx.lineTo(x + c, y + c + r);
      ctx.moveTo(x + c - r, y + c);
      ctx.lineTo(x + c + r, y + c);
      ctx.stroke();
      break;
    default:
      break;
  }
  ctx.restore();
}

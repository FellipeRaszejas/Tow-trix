import { useEffect, useRef } from 'react';
import { getCells } from '../engine/tetrominoes.js';
import { drawMino } from '../renderers/drawMino.js';
import { NEON_DARK } from '../renderers/themes.js';

// Desenha 1 peça centralizada numa caixa 4x4. Usado pela fila (Next) e pelo Hold.
// dimmed: peça apagada (ex.: hold já usado nesta peça).
export function PiecePreview({ type, cell = 20, dimmed = false, label, theme = NEON_DARK, patterns = false }) {
  const canvasRef = useRef(null);
  const box = cell * 4;

  useEffect(() => {
    const canvas = canvasRef.current;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = box * dpr;
    canvas.height = box * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, box, box);
    if (!type) return;

    // Centraliza a peça pelo retângulo que ela realmente ocupa.
    const cells = getCells({ type, rotation: 0, x: 0, y: 0 });
    const xs = cells.map((c) => c.x);
    const ys = cells.map((c) => c.y);
    const offsetX = (box - (Math.max(...xs) - Math.min(...xs) + 1) * cell) / 2 - Math.min(...xs) * cell;
    const offsetY = (box - (Math.max(...ys) - Math.min(...ys) + 1) * cell) / 2 - Math.min(...ys) * cell;
    for (const { x, y } of cells) {
      drawMino(ctx, offsetX + x * cell, offsetY + y * cell, cell, type, theme, {
        alpha: dimmed ? 0.3 : 1,
        patterns,
      });
    }
  }, [type, cell, box, dimmed, theme, patterns]);

  return (
    <canvas
      ref={canvasRef}
      className="piece-canvas"
      style={{ width: box, height: box }}
      aria-label={`${label}: ${type ?? 'vazio'}`}
    />
  );
}

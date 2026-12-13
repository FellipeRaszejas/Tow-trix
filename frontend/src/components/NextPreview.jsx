import { useEffect, useRef } from 'react';
import { getCells } from '../engine/tetrominoes.js';
import { drawMino } from '../renderers/drawMino.js';
import { NEON_DARK } from '../renderers/themes.js';

const CELL = 20;
const BOX = CELL * 4;

// Prévia da próxima peça (RF03). Sprint 1 mostra 1; a fila de 3 vem junto com o Hold.
export function NextPreview({ type }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = BOX * dpr;
    canvas.height = BOX * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, BOX, BOX);
    if (!type) return;

    // Centraliza a peça na caixa 4x4 pelo seu retângulo ocupado.
    const cells = getCells({ type, rotation: 0, x: 0, y: 0 });
    const xs = cells.map((c) => c.x);
    const ys = cells.map((c) => c.y);
    const offsetX = (BOX - (Math.max(...xs) - Math.min(...xs) + 1) * CELL) / 2 - Math.min(...xs) * CELL;
    const offsetY = (BOX - (Math.max(...ys) - Math.min(...ys) + 1) * CELL) / 2 - Math.min(...ys) * CELL;
    for (const { x, y } of cells) {
      drawMino(ctx, offsetX + x * CELL, offsetY + y * CELL, CELL, NEON_DARK.pieces[type]);
    }
  }, [type]);

  return <canvas ref={canvasRef} className="next-canvas" style={{ width: BOX, height: BOX }} aria-label={`Próxima peça: ${type ?? 'nenhuma'}`} />;
}

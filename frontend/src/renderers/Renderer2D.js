import { BOARD_COLS, VISIBLE_ROWS } from '../engine/constants.js';
import { drawMino } from './drawMino.js';
import { NEON_DARK } from './themes.js';

const LINE_FLASH_MS = 300;
const DROP_GLOW_MS = 180;
const TEXT_POPUP_MS = 900;

// Renderer 2D (Canvas). Consumidor passivo: só lê o snapshot do engine, nunca altera regras.
export class Renderer2D {
  constructor(canvas, theme = NEON_DARK) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.theme = theme;
    this.patterns = false; // RF14: padrões de daltonismo
    this.cellSize = 24;
    this.effects = []; // efeitos genéricos temporários (flash de linha, brilho de hard drop)
  }

  // Ajusta o canvas ao espaço disponível, respeitando o devicePixelRatio (tela nítida).
  resize(maxWidth, maxHeight) {
    this.cellSize = Math.max(8, Math.floor(Math.min(maxWidth / BOARD_COLS, maxHeight / VISIBLE_ROWS)));
    const width = this.cellSize * BOARD_COLS;
    const height = this.cellSize * VISIBLE_ROWS;
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = width * dpr;
    this.canvas.height = height * dpr;
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Troca de tema/opções em tempo real: vale a partir do próximo frame (RF13).
  setTheme(theme) {
    this.theme = theme;
  }

  setPatterns(enabled) {
    this.patterns = enabled;
  }

  // ---------- Efeitos (disparados pelos eventos do engine) ----------
  flashRows(rows, now) {
    this.effects.push({ kind: 'rows', rows, start: now, duration: LINE_FLASH_MS });
  }

  glowCells(cells, now) {
    this.effects.push({ kind: 'cells', cells, start: now, duration: DROP_GLOW_MS });
  }

  // Texto curto que sobe e some (pontos, combo).
  showText(text, now) {
    this.effects = this.effects.filter((effect) => effect.kind !== 'text'); // só um texto por vez
    this.effects.push({ kind: 'text', text, start: now, duration: TEXT_POPUP_MS });
  }

  // ---------- Desenho ----------
  // particles: lista do ParticleSystem (coordenadas em células).
  draw(snapshot, now, particles = []) {
    const { ctx, cellSize: size, theme } = this;
    const width = size * BOARD_COLS;
    const height = size * VISIBLE_ROWS;

    ctx.fillStyle = theme.background;
    ctx.fillRect(0, 0, width, height);
    this.drawGrid(width, height);

    snapshot.board.forEach((row, y) =>
      row.forEach((type, x) => {
        if (type) drawMino(ctx, x * size, y * size, size, type, theme, { patterns: this.patterns });
      }),
    );

    // [8] Ghost piece: só o contorno, desenhado antes da peça ativa (que fica por cima).
    if (snapshot.ghost) {
      const color = theme.pieces[snapshot.ghost.type];
      for (const { x, y } of snapshot.ghost.cells) this.drawGhostCell(x * size, y * size, color);
    }

    if (snapshot.active) {
      const { type } = snapshot.active;
      for (const { x, y } of snapshot.active.cells) {
        drawMino(ctx, x * size, y * size, size, type, theme, { patterns: this.patterns });
      }
    }

    this.drawEffects(now);
    this.drawParticles(particles);
  }

  drawGhostCell(px, py, color) {
    const { ctx, cellSize: size } = this;
    const inset = Math.max(2, size * 0.12);
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, size * 0.06);
    ctx.setLineDash([size * 0.18, size * 0.1]);
    ctx.strokeRect(px + inset, py + inset, size - inset * 2, size - inset * 2);
    ctx.restore();
  }

  drawGrid(width, height) {
    const { ctx, cellSize: size, theme } = this;
    ctx.strokeStyle = theme.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < BOARD_COLS; x++) {
      ctx.moveTo(x * size + 0.5, 0);
      ctx.lineTo(x * size + 0.5, height);
    }
    for (let y = 1; y < VISIBLE_ROWS; y++) {
      ctx.moveTo(0, y * size + 0.5);
      ctx.lineTo(width, y * size + 0.5);
    }
    ctx.stroke();
  }

  drawEffects(now) {
    const { ctx, cellSize: size, theme } = this;
    this.effects = this.effects.filter((effect) => now - effect.start < effect.duration);

    for (const effect of this.effects) {
      const alpha = 1 - (now - effect.start) / effect.duration; // some linearmente
      const flat = theme.minoStyle === 'flat'; // tema claro: flash discreto e sem glow (senão vira "mancha")
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha) * (flat ? 0.3 : 0.85);
      ctx.fillStyle = theme.flash;
      ctx.shadowColor = theme.flash;
      ctx.shadowBlur = flat ? 0 : size;
      if (effect.kind === 'text') {
        this.drawTextEffect(effect, 1 - alpha);
      } else if (effect.kind === 'rows') {
        for (const y of effect.rows) ctx.fillRect(0, y * size, size * BOARD_COLS, size);
      } else {
        for (const { x, y } of effect.cells) ctx.fillRect(x * size, y * size, size, size);
      }
      ctx.restore();
    }
  }

  // Partículas: quadradinhos com brilho aditivo ('lighter') nos temas escuros.
  drawParticles(particles) {
    if (particles.length === 0) return;
    const { ctx, cellSize: size, theme } = this;
    ctx.save();
    ctx.globalCompositeOperation = theme.minoStyle === 'flat' ? 'source-over' : 'lighter';
    for (const p of particles) {
      const side = p.size * size;
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x * size - side / 2, p.y * size - side / 2, side, side);
    }
    ctx.restore();
  }

  drawTextEffect(effect, progress) {
    const { ctx, cellSize: size, theme } = this;
    const width = size * BOARD_COLS;
    ctx.globalAlpha = Math.max(0, 1 - progress);
    ctx.font = `700 ${Math.round(size * 0.75)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = theme.accent;
    ctx.shadowBlur = size * 0.5;
    ctx.fillStyle = theme.flash;
    ctx.fillText(effect.text, width / 2, size * (VISIBLE_ROWS / 2 - progress * 2));
  }

  dispose() {
    this.effects = [];
  }
}

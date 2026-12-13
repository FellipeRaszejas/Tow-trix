import {
  BOARD_COLS,
  GRAVITY_MS,
  GameStatus,
  HARD_DROP_POINTS_PER_CELL,
  HIDDEN_ROWS,
  LINE_CLEAR_POINTS,
  SOFT_DROP_POINTS_PER_CELL,
} from './constants.js';
import { clearFullLines, createBoard, isValidPosition, lockPiece } from './board.js';
import { getCells, getShape } from './tetrominoes.js';
import { getKicks } from './srs.js';
import { createBag, createRng } from './random.js';

// Núcleo lógico do jogo: máquina de estados finita e determinística.
// Não conhece DOM, Canvas nem React. Renderers só leem getSnapshot().
export class GameEngine {
  constructor({ seed = Date.now() } = {}) {
    this.seed = seed >>> 0;
    this.listeners = new Map();
    this.reset();
  }

  // ---------- Eventos (efeitos visuais, áudio, envio de score) ----------
  on(event, handler) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(handler);
    return () => this.listeners.get(event).delete(handler); // função para cancelar
  }

  emit(event, payload) {
    this.listeners.get(event)?.forEach((handler) => handler(payload));
  }

  // ---------- Ciclo de vida ----------
  reset() {
    this.board = createBoard();
    this.nextPiece = createBag(createRng(this.seed));
    this.nextType = this.nextPiece();
    this.active = null;
    this.score = 0;
    this.lines = 0;
    this.gravityElapsed = 0;
    this.status = GameStatus.READY;
  }

  // seed opcional: cada partida nova pode ter sua própria sequência de peças.
  start({ seed } = {}) {
    if (this.status === GameStatus.PLAYING || this.status === GameStatus.PAUSED) return;
    if (seed !== undefined) this.seed = seed >>> 0;
    if (seed !== undefined || this.status !== GameStatus.READY) this.reset();
    this.status = GameStatus.PLAYING;
    this.spawn();
  }

  togglePause() {
    if (this.status === GameStatus.PLAYING) this.status = GameStatus.PAUSED;
    else if (this.status === GameStatus.PAUSED) this.status = GameStatus.PLAYING;
  }

  // Chamado pelo game loop em passos fixos (fixed timestep).
  update(deltaMs) {
    if (this.status !== GameStatus.PLAYING) return;
    this.gravityElapsed += deltaMs;
    while (this.gravityElapsed >= GRAVITY_MS && this.status === GameStatus.PLAYING) {
      this.gravityElapsed -= GRAVITY_MS;
      this.stepDown();
    }
  }

  // ---------- Comandos do jogador ----------
  moveLeft() {
    return this.tryMove(-1, 0);
  }

  moveRight() {
    return this.tryMove(1, 0);
  }

  softDrop() {
    if (!this.canAct()) return false;
    if (this.tryMove(0, 1)) {
      this.score += SOFT_DROP_POINTS_PER_CELL;
      this.gravityElapsed = 0; // o jogador já desceu a peça; reinicia o tick
      return true;
    }
    this.lockActive(); // [1] sem lock delay na Sprint 1: encostou e desceu => fixa
    return false;
  }

  hardDrop() {
    if (!this.canAct()) return 0;
    let distance = 0;
    while (this.tryMove(0, 1)) distance++;
    this.score += distance * HARD_DROP_POINTS_PER_CELL;
    this.emit('hardDrop', { cells: this.visibleCells(getCells(this.active)), distance });
    this.lockActive();
    return distance;
  }

  rotateClockwise() {
    return this.tryRotate(1);
  }

  rotateCounterClockwise() {
    return this.tryRotate(-1);
  }

  // ---------- Leitura para renderers (read-only) ----------
  getSnapshot() {
    return {
      status: this.status,
      score: this.score,
      lines: this.lines,
      nextType: this.nextType,
      board: this.board.slice(HIDDEN_ROWS).map((row) => [...row]),
      active: this.active
        ? { type: this.active.type, cells: this.visibleCells(getCells(this.active)) }
        : null,
    };
  }

  // ---------- Regras internas ----------
  canAct() {
    return this.status === GameStatus.PLAYING && this.active !== null;
  }

  spawn() {
    const type = this.nextType;
    this.nextType = this.nextPiece();
    const width = getShape(type, 0)[0].length;
    // y = HIDDEN_ROWS - 1: a parte de baixo da peça já aparece na 1ª linha visível,
    // e a de cima fica na spawn zone escondida.
    const piece = { type, rotation: 0, x: Math.floor((BOARD_COLS - width) / 2), y: HIDDEN_ROWS - 1 };

    // Block out: a nova peça já nasce colidindo => fim de jogo (RF10).
    if (!isValidPosition(this.board, piece)) {
      this.active = null;
      this.endGame('blockOut');
      return;
    }
    this.active = piece;
    this.gravityElapsed = 0;
  }

  tryMove(dx, dy) {
    if (!this.canAct()) return false;
    const moved = { ...this.active, x: this.active.x + dx, y: this.active.y + dy };
    if (!isValidPosition(this.board, moved)) return false;
    this.active = moved;
    return true;
  }

  // Testa cada kick do SRS em ordem; aplica o primeiro que couber (RF07).
  tryRotate(direction) {
    if (!this.canAct()) return false;
    const from = this.active.rotation;
    const to = (from + direction + 4) % 4;
    for (const [dx, dy] of getKicks(this.active.type, from, to)) {
      const candidate = { ...this.active, rotation: to, x: this.active.x + dx, y: this.active.y + dy };
      if (isValidPosition(this.board, candidate)) {
        this.active = candidate;
        return true;
      }
    }
    return false;
  }

  stepDown() {
    if (!this.tryMove(0, 1)) this.lockActive(); // [1] gravity bloqueada => fixa
  }

  lockActive() {
    const piece = this.active;
    const cells = getCells(piece);
    this.board = lockPiece(this.board, piece);
    this.active = null;

    // Lock out: a peça foi fixada inteira acima da área visível => fim de jogo.
    if (cells.every(({ y }) => y < HIDDEN_ROWS)) {
      this.endGame('lockOut');
      return;
    }

    // Line clear instantâneo (decisão da Sprint 1). O efeito visual é do renderer.
    const { board, clearedRows } = clearFullLines(this.board);
    if (clearedRows.length > 0) {
      this.board = board;
      this.lines += clearedRows.length;
      this.score += LINE_CLEAR_POINTS[clearedRows.length];
      this.emit('linesCleared', {
        rows: clearedRows.map((y) => y - HIDDEN_ROWS).filter((y) => y >= 0),
        count: clearedRows.length,
      });
    }
    this.spawn();
  }

  endGame(reason) {
    this.status = GameStatus.GAME_OVER;
    this.emit('gameOver', { score: this.score, lines: this.lines, reason });
  }

  // Converte y do tabuleiro completo para y da área visível e descarta o que está escondido.
  visibleCells(cells) {
    return cells.map(({ x, y }) => ({ x, y: y - HIDDEN_ROWS })).filter(({ y }) => y >= 0);
  }
}

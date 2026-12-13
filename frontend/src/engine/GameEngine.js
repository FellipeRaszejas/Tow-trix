import {
  BOARD_COLS,
  EndReason,
  GameStatus,
  HARD_DROP_POINTS_PER_CELL,
  HIDDEN_ROWS,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  NEXT_QUEUE_SIZE,
  SOFT_DROP_POINTS_PER_CELL,
  TIME_LIMIT_MS,
} from './constants.js';
import { clearFullLines, createBoard, isValidPosition, lockPiece } from './board.js';
import { getCells, getShape } from './tetrominoes.js';
import { getKicks } from './srs.js';
import { createBag, createRng } from './random.js';
import { gravityIntervalAt, lineClearScore } from './scoring.js';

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
    // [5] Fila de próximas peças: sempre com NEXT_QUEUE_SIZE itens, abastecida pelo 7-bag.
    this.nextQueue = Array.from({ length: NEXT_QUEUE_SIZE }, () => this.nextPiece());
    this.active = null;
    // [6] Hold: tipo guardado e se a troca ainda é permitida para a peça atual (1 por peça fixada).
    this.holdType = null;
    this.canHold = true;
    // [7] Estatísticas da partida (enviadas ao backend).
    this.piecesPlaced = 0;
    this.holdsUsed = 0;
    this.score = 0;
    this.lines = 0;
    this.elapsedMs = 0; // [1] tempo jogado (pausa não conta)
    this.gravityElapsed = 0; // [2] tempo acumulado até a próxima queda
    this.combo = -1; // [4] -1 = sem sequência; 0 = 1ª limpeza; n = n-ésima seguida
    this.maxCombo = 0;
    this.resetLockState();
    this.status = GameStatus.READY;
  }

  // [3] Estado do lock delay da peça ativa.
  resetLockState() {
    this.lockElapsed = 0;
    this.lockResets = 0;
    this.lowestY = -Infinity;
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

  // [9] Encerrar a partida pelo menu (RF19). Gera o mesmo evento gameOver, com motivo QUIT.
  quit() {
    if (this.status !== GameStatus.PLAYING && this.status !== GameStatus.PAUSED) return false;
    this.endGame(EndReason.QUIT);
    return true;
  }

  get remainingMs() {
    return Math.max(TIME_LIMIT_MS - this.elapsedMs, 0);
  }

  // Chamado pelo game loop em passos fixos (fixed timestep).
  update(deltaMs) {
    if (this.status !== GameStatus.PLAYING) return;

    // [1] Timer regressivo: zerou => fim de jogo.
    this.elapsedMs = Math.min(this.elapsedMs + deltaMs, TIME_LIMIT_MS);
    if (this.elapsedMs >= TIME_LIMIT_MS) {
      this.endGame(EndReason.TIME_UP);
      return;
    }
    if (!this.active) return;

    // [2] Gravity: a velocidade depende do tempo já jogado.
    this.gravityElapsed += deltaMs;
    const interval = gravityIntervalAt(this.elapsedMs);
    while (this.gravityElapsed >= interval) {
      this.gravityElapsed -= interval;
      if (!this.tryMove(0, 1)) {
        this.gravityElapsed = 0; // encostou: quem decide agora é o lock delay
        break;
      }
    }

    // [3] Lock delay: só conta enquanto a peça está apoiada.
    if (this.isGrounded()) {
      this.lockElapsed += deltaMs;
      if (this.lockElapsed >= LOCK_DELAY_MS) this.lockActive();
    } else {
      this.lockElapsed = 0;
    }
  }

  // ---------- Comandos do jogador ----------
  moveLeft() {
    return this.playerAction(() => this.tryMove(-1, 0));
  }

  moveRight() {
    return this.playerAction(() => this.tryMove(1, 0));
  }

  // Soft drop desce 1 linha. Encostado, não fixa na hora: o lock delay cuida disso.
  softDrop() {
    if (!this.canAct()) return false;
    if (!this.tryMove(0, 1)) return false;
    this.score += SOFT_DROP_POINTS_PER_CELL;
    this.gravityElapsed = 0; // o jogador já desceu a peça; reinicia o tick
    return true;
  }

  hardDrop() {
    if (!this.canAct()) return 0;
    let distance = 0;
    while (this.tryMove(0, 1)) distance++;
    this.score += distance * HARD_DROP_POINTS_PER_CELL;
    this.emit('hardDrop', { type: this.active.type, cells: this.visibleCells(getCells(this.active)), distance });
    this.lockActive(); // hard drop ignora o lock delay
    return distance;
  }

  rotateClockwise() {
    return this.playerAction(() => this.tryRotate(1));
  }

  rotateCounterClockwise() {
    return this.playerAction(() => this.tryRotate(-1));
  }

  // [6] Hold (RF04): guarda a peça atual. Se já havia uma guardada, troca as duas.
  // Só 1 vez por peça: libera de novo quando uma peça é fixada.
  hold() {
    if (!this.canAct() || !this.canHold) return false;
    const current = this.active.type;
    const fromHold = this.holdType;
    this.holdType = current;
    this.canHold = false;
    this.holdsUsed++;
    this.emit('hold', { type: current });
    this.spawn(fromHold ?? this.takeFromQueue());
    return true;
  }

  // ---------- Leitura para renderers (read-only) ----------
  getSnapshot() {
    return {
      status: this.status,
      score: this.score,
      lines: this.lines,
      combo: Math.max(this.combo, 0),
      maxCombo: this.maxCombo,
      remainingMs: this.remainingMs,
      gravityMs: gravityIntervalAt(this.elapsedMs),
      nextQueue: [...this.nextQueue],
      holdType: this.holdType,
      canHold: this.canHold,
      piecesPlaced: this.piecesPlaced,
      holdsUsed: this.holdsUsed,
      board: this.board.slice(HIDDEN_ROWS).map((row) => [...row]),
      active: this.active
        ? { type: this.active.type, cells: this.visibleCells(getCells(this.active)) }
        : null,
      ghost: this.active ? { type: this.active.type, cells: this.visibleCells(getCells(this.ghostPiece())) } : null,
    };
  }

  // [8] Ghost piece (RF05): onde a peça ativa pararia num hard drop agora.
  ghostPiece() {
    let ghost = this.active;
    for (;;) {
      const below = { ...ghost, y: ghost.y + 1 };
      if (!isValidPosition(this.board, below)) return ghost;
      ghost = below;
    }
  }

  // ---------- Regras internas ----------
  canAct() {
    return this.status === GameStatus.PLAYING && this.active !== null;
  }

  isGrounded() {
    return this.active !== null && !isValidPosition(this.board, { ...this.active, y: this.active.y + 1 });
  }

  // [3] Movimento/rotação do jogador. Se der certo com a peça apoiada, reinicia o lock delay
  // (no máximo MAX_LOCK_RESETS vezes; depois disso, a peça fixa quando o tempo acabar).
  playerAction(action) {
    if (!this.canAct()) return false;
    const succeeded = action();
    if (succeeded && this.isGrounded() && this.lockResets < MAX_LOCK_RESETS) {
      this.lockElapsed = 0;
      this.lockResets++;
    }
    return succeeded;
  }

  // [5] Tira a 1ª peça da fila e repõe no final.
  takeFromQueue() {
    const type = this.nextQueue.shift();
    this.nextQueue.push(this.nextPiece());
    return type;
  }

  // type opcional: o hold passa a peça que estava guardada; sem type, vem da fila.
  spawn(type = this.takeFromQueue()) {
    const width = getShape(type, 0)[0].length;
    // y = HIDDEN_ROWS - 1: a parte de baixo da peça já aparece na 1ª linha visível,
    // e a de cima fica na spawn zone escondida.
    const piece = { type, rotation: 0, x: Math.floor((BOARD_COLS - width) / 2), y: HIDDEN_ROWS - 1 };

    // Block out: a nova peça já nasce colidindo => fim de jogo (RF10).
    if (!isValidPosition(this.board, piece)) {
      this.active = null;
      this.endGame(EndReason.BLOCK_OUT);
      return;
    }
    this.active = piece;
    this.gravityElapsed = 0;
    this.resetLockState();
    this.lowestY = piece.y;
  }

  tryMove(dx, dy) {
    if (!this.canAct()) return false;
    const moved = { ...this.active, x: this.active.x + dx, y: this.active.y + dy };
    if (!isValidPosition(this.board, moved)) return false;
    this.active = moved;
    // [3] Chegou a uma linha mais baixa que antes: zera o contador de resets (Guideline).
    if (moved.y > this.lowestY) {
      this.lowestY = moved.y;
      this.lockResets = 0;
      this.lockElapsed = 0;
    }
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
        if (candidate.y > this.lowestY) {
          this.lowestY = candidate.y;
          this.lockResets = 0;
        }
        return true;
      }
    }
    return false;
  }

  lockActive() {
    const piece = this.active;
    const cells = getCells(piece);
    this.board = lockPiece(this.board, piece);
    this.active = null;
    this.piecesPlaced++; // [7]
    this.canHold = true; // [6] peça fixada libera o hold para a próxima

    // Lock out: a peça foi fixada inteira acima da área visível => fim de jogo.
    if (cells.every(({ y }) => y < HIDDEN_ROWS)) {
      this.endGame(EndReason.LOCK_OUT);
      return;
    }

    // Line clear instantâneo. O efeito visual é do renderer.
    const { board, clearedRows } = clearFullLines(this.board);
    if (clearedRows.length > 0) {
      // Conteúdo das linhas removidas, lido ANTES de trocar o board: as partículas usam a cor de cada bloco.
      const clearedCells = clearedRows
        .filter((y) => y >= HIDDEN_ROWS)
        .map((y) => ({ y: y - HIDDEN_ROWS, types: [...this.board[y]] }));
      this.combo++; // [4] limpou de novo => sequência continua
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.board = board;
      this.lines += clearedRows.length;
      const points = lineClearScore(clearedRows.length, this.combo);
      this.score += points;
      this.emit('linesCleared', {
        rows: clearedRows.map((y) => y - HIDDEN_ROWS).filter((y) => y >= 0),
        clearedCells,
        count: clearedRows.length,
        combo: this.combo,
        points,
      });
    } else {
      this.combo = -1; // [4] peça fixada sem limpar => sequência quebra
    }
    this.spawn();
  }

  endGame(reason) {
    this.status = GameStatus.GAME_OVER;
    this.active = null;
    this.emit('gameOver', {
      score: this.score,
      lines: this.lines,
      maxCombo: this.maxCombo,
      piecesPlaced: this.piecesPlaced, // [7]
      holdsUsed: this.holdsUsed,
      durationMs: Math.round(this.elapsedMs),
      reason,
    });
  }

  // Converte y do tabuleiro completo para y da área visível e descarta o que está escondido.
  visibleCells(cells) {
    return cells.map(({ x, y }) => ({ x, y: y - HIDDEN_ROWS })).filter(({ y }) => y >= 0);
  }
}

import { beforeEach, describe, expect, it } from 'vitest';
import { GameEngine } from '../GameEngine.js';
import { createBag, createRng } from '../random.js';
import { EndReason, HIDDEN_ROWS, NEXT_QUEUE_SIZE, TIME_LIMIT_MS, TOTAL_ROWS } from '../constants.js';

const SEED = 2024;
// Sequência esperada do 7-bag com a mesma seed (mesma função que o engine usa, sem mock).
const expectedSequence = (count) => {
  const next = createBag(createRng(SEED));
  return Array.from({ length: count }, next);
};

const clearBoard = (engine) => {
  for (let y = 0; y < TOTAL_ROWS; y++) engine.board[y] = Array(10).fill(null);
};

describe('Sprint 3 — fila, hold, ghost e estatísticas', () => {
  let engine;

  beforeEach(() => {
    engine = new GameEngine({ seed: SEED });
    engine.start();
  });

  describe('fila de próximas peças (RF03)', () => {
    it(`mostra ${NEXT_QUEUE_SIZE} peças na ordem exata do 7-bag`, () => {
      const sequence = expectedSequence(1 + NEXT_QUEUE_SIZE);
      expect(engine.active.type).toBe(sequence[0]);
      expect(engine.getSnapshot().nextQueue).toEqual(sequence.slice(1));
    });

    it('ao fixar uma peça, a fila anda uma posição', () => {
      const sequence = expectedSequence(2 + NEXT_QUEUE_SIZE);
      engine.hardDrop();
      expect(engine.active.type).toBe(sequence[1]);
      expect(engine.getSnapshot().nextQueue).toEqual(sequence.slice(2, 2 + NEXT_QUEUE_SIZE));
    });

    it('snapshot devolve uma cópia da fila', () => {
      engine.getSnapshot().nextQueue.push('X');
      expect(engine.nextQueue).toHaveLength(NEXT_QUEUE_SIZE);
    });
  });

  describe('hold (RF04)', () => {
    it('1º hold guarda a peça atual e puxa a próxima da fila', () => {
      const [first, second] = expectedSequence(2);
      expect(engine.hold()).toBe(true);
      const snap = engine.getSnapshot();
      expect(snap.holdType).toBe(first);
      expect(engine.active.type).toBe(second);
      expect(snap.canHold).toBe(false);
      expect(snap.holdsUsed).toBe(1);
    });

    it('só 1 hold por peça: o 2º é recusado até fixar', () => {
      engine.hold();
      const activeBefore = engine.active.type;
      expect(engine.hold()).toBe(false);
      expect(engine.active.type).toBe(activeBefore);
      expect(engine.holdsUsed).toBe(1);
    });

    it('depois de fixar, o hold troca a peça atual pela guardada', () => {
      const [first, , third] = expectedSequence(3);
      engine.hold(); // guarda first, ativa second
      engine.hardDrop(); // fixa second, ativa third
      expect(engine.active.type).toBe(third);
      expect(engine.hold()).toBe(true);
      expect(engine.active.type).toBe(first);
      expect(engine.holdType).toBe(third);
    });

    it('a peça que sai do hold nasce na posição e rotação de spawn', () => {
      engine.hold();
      engine.hardDrop();
      engine.rotateClockwise();
      engine.moveLeft();
      engine.hold();
      expect(engine.active.rotation).toBe(0);
      expect(engine.active.y).toBe(HIDDEN_ROWS - 1);
    });

    it('hold é recusado fora de PLAYING', () => {
      engine.togglePause();
      expect(engine.hold()).toBe(false);
    });

    it('hold que traz peça para spawn bloqueado encerra com BLOCK_OUT', () => {
      engine.hold();
      engine.hardDrop();
      clearBoard(engine);
      // Enche a linha de spawn visível: qualquer peça que nascer colide.
      engine.board[HIDDEN_ROWS] = Array(10).fill('Z');
      engine.active.y = 0; // a peça atual fica acima do bloqueio (setup)
      const events = [];
      engine.on('gameOver', (e) => events.push(e));
      engine.hold();
      expect(engine.getSnapshot().status).toBe('GAME_OVER');
      expect(events[0].reason).toBe(EndReason.BLOCK_OUT);
    });
  });

  describe('ghost piece (RF05)', () => {
    it('no tabuleiro vazio, o ghost fica no fundo, na mesma coluna', () => {
      clearBoard(engine);
      engine.active = { type: 'O', rotation: 0, x: 4, y: HIDDEN_ROWS - 1 };
      const { ghost } = engine.getSnapshot();
      expect(ghost.cells.map((c) => c.y).sort()).toEqual([13, 13, 14, 14]);
      expect(new Set(ghost.cells.map((c) => c.x))).toEqual(new Set([4, 5]));
    });

    it('o ghost é exatamente onde o hard drop deixa a peça', () => {
      engine.moveLeft();
      engine.rotateClockwise();
      const ghostCells = engine.getSnapshot().ghost.cells;
      const type = engine.active.type;
      engine.hardDrop();
      const lockedCells = [];
      engine.board.forEach((row, y) =>
        row.forEach((cell, x) => cell === type && lockedCells.push({ x, y: y - HIDDEN_ROWS })),
      );
      expect(lockedCells).toEqual(expect.arrayContaining(ghostCells));
    });

    it('o ghost para em cima de blocos', () => {
      clearBoard(engine);
      engine.board[TOTAL_ROWS - 1][4] = 'J';
      engine.active = { type: 'O', rotation: 0, x: 4, y: HIDDEN_ROWS - 1 };
      const maxY = Math.max(...engine.getSnapshot().ghost.cells.map((c) => c.y));
      expect(maxY).toBe(TOTAL_ROWS - 2 - HIDDEN_ROWS);
    });

    it('sem peça ativa, não há ghost', () => {
      engine.endGame(EndReason.TIME_UP);
      expect(engine.getSnapshot().ghost).toBeNull();
    });
  });

  describe('estatísticas (enviadas ao backend)', () => {
    it('conta peças fixadas', () => {
      engine.hardDrop();
      engine.hardDrop();
      expect(engine.getSnapshot().piecesPlaced).toBe(2);
    });

    it('gameOver envia piecesPlaced, holdsUsed e durationMs', () => {
      const events = [];
      engine.on('gameOver', (e) => events.push(e));
      engine.hold();
      engine.hardDrop();
      engine.update(TIME_LIMIT_MS);
      expect(events[0]).toMatchObject({
        piecesPlaced: 1,
        holdsUsed: 1,
        durationMs: TIME_LIMIT_MS,
        reason: EndReason.TIME_UP,
      });
    });

    it('as regras de consistência que o backend valida sempre valem', () => {
      // Partida longa automática: hard drop em colunas variadas + holds.
      let i = 0;
      while (engine.getSnapshot().status === 'PLAYING' && i < 500) {
        if (i % 5 === 0) engine.hold();
        for (let m = 0; m < i % 4; m++) engine.moveLeft();
        for (let m = 0; m < (i * 7) % 6; m++) engine.moveRight();
        engine.hardDrop();
        engine.update(50);
        i++;
      }
      const s = engine.getSnapshot();
      expect(s.lines * 10).toBeLessThanOrEqual(s.piecesPlaced * 4);
      expect(s.holdsUsed).toBeLessThanOrEqual(s.piecesPlaced + 1);
      expect(s.maxCombo === 0 || s.maxCombo < s.lines).toBe(true);
    });
  });
});

import { beforeEach, describe, expect, it } from 'vitest';
import { GameEngine } from '../GameEngine.js';
import { gravityIntervalAt, lineClearScore } from '../scoring.js';
import {
  EndReason,
  GRAVITY_END_MS,
  GRAVITY_START_MS,
  GameStatus,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  TIME_LIMIT_MS,
  TOTAL_ROWS,
} from '../constants.js';

// Setup de teste: peça conhecida como ativa (sem mocks; é o próprio engine).
const placeActive = (engine, piece) => {
  engine.active = { rotation: 0, ...piece };
  engine.lowestY = engine.active.y;
  engine.lockElapsed = 0;
  engine.lockResets = 0;
};

const BOTTOM_O_Y = TOTAL_ROWS - 2; // O apoiada no fundo

// Deixa as 2 últimas linhas cheias, menos as colunas 0 e 1 (encaixe exato para uma O).
const prepareTwoLineGap = (engine) => {
  for (let y = 0; y < TOTAL_ROWS; y++) engine.board[y] = Array(10).fill(null);
  engine.board[TOTAL_ROWS - 1] = [null, null, ...Array(8).fill('L')];
  engine.board[TOTAL_ROWS - 2] = [null, null, ...Array(8).fill('L')];
};

describe('scoring (funções puras)', () => {
  it.each([
    [0, GRAVITY_START_MS],
    [TIME_LIMIT_MS / 2, (GRAVITY_START_MS + GRAVITY_END_MS) / 2],
    [TIME_LIMIT_MS, GRAVITY_END_MS],
    [TIME_LIMIT_MS * 2, GRAVITY_END_MS], // não passa do limite
    [-1000, GRAVITY_START_MS],
  ])('gravityIntervalAt(%i) = %i ms', (elapsed, expected) => {
    expect(gravityIntervalAt(elapsed)).toBeCloseTo(expected);
  });

  it.each([
    [1, 0, 100],
    [4, 0, 800],
    [2, 1, 350],
    [1, 3, 250],
  ])('lineClearScore(%i linhas, combo %i) = %i', (lines, combo, expected) => {
    expect(lineClearScore(lines, combo)).toBe(expected);
  });

  it('lineClearScore rejeita quantidade inválida', () => {
    expect(() => lineClearScore(5, 0)).toThrow('Quantidade de linhas inválida');
  });
});

describe('Sprint 2 — timer, lock delay e combos', () => {
  let engine;

  beforeEach(() => {
    engine = new GameEngine({ seed: 99 });
    engine.start();
  });

  describe('timer (RF08 / RF10)', () => {
    it('começa com 120 s', () => {
      expect(engine.getSnapshot().remainingMs).toBe(TIME_LIMIT_MS);
    });

    it('encerra com TIME_UP quando o tempo zera', () => {
      const events = [];
      engine.on('gameOver', (e) => events.push(e));
      engine.update(TIME_LIMIT_MS - 1);
      expect(engine.getSnapshot().status).toBe(GameStatus.PLAYING);
      engine.update(1);
      const snap = engine.getSnapshot();
      expect(snap.status).toBe(GameStatus.GAME_OVER);
      expect(snap.remainingMs).toBe(0);
      expect(events).toHaveLength(1);
      expect(events[0].reason).toBe(EndReason.TIME_UP);
    });

    it('pausa congela o cronômetro', () => {
      engine.update(1000);
      engine.togglePause();
      engine.update(5000);
      expect(engine.getSnapshot().remainingMs).toBe(TIME_LIMIT_MS - 1000);
    });

    it('a gravity acelera com o tempo', () => {
      expect(engine.getSnapshot().gravityMs).toBe(GRAVITY_START_MS);
      engine.update(TIME_LIMIT_MS / 2);
      expect(engine.getSnapshot().gravityMs).toBeCloseTo((GRAVITY_START_MS + GRAVITY_END_MS) / 2);
    });
  });

  describe('lock delay (500 ms)', () => {
    beforeEach(() => {
      for (let y = 0; y < TOTAL_ROWS; y++) engine.board[y] = Array(10).fill(null);
      placeActive(engine, { type: 'O', x: 4, y: BOTTOM_O_Y });
    });

    it('peça apoiada só fixa depois de LOCK_DELAY_MS', () => {
      engine.update(LOCK_DELAY_MS - 1);
      expect(engine.active.type).toBe('O');
      expect(engine.board[TOTAL_ROWS - 1][4]).toBeNull();
      engine.update(1);
      expect(engine.board[TOTAL_ROWS - 1][4]).toBe('O');
    });

    it('soft drop no fundo não fixa na hora', () => {
      expect(engine.softDrop()).toBe(false);
      expect(engine.board[TOTAL_ROWS - 1][4]).toBeNull();
    });

    it('mover a peça apoiada reinicia o lock delay', () => {
      engine.update(400);
      expect(engine.moveLeft()).toBe(true);
      engine.update(400); // 800 ms no total, mas o contador foi zerado
      expect(engine.board[TOTAL_ROWS - 1][3]).toBeNull();
      engine.update(100);
      expect(engine.board[TOTAL_ROWS - 1][3]).toBe('O');
    });

    it(`depois de ${MAX_LOCK_RESETS} resets, mover não segura mais a peça`, () => {
      for (let i = 0; i < MAX_LOCK_RESETS; i++) {
        engine.update(400);
        if (i % 2 === 0) engine.moveLeft();
        else engine.moveRight();
      }
      engine.update(400);
      engine.moveLeft(); // 16º movimento: não reinicia
      engine.update(100);
      expect(engine.board[TOTAL_ROWS - 1].some((cell) => cell === 'O')).toBe(true);
    });

    it('hard drop ignora o lock delay', () => {
      engine.hardDrop();
      expect(engine.board[TOTAL_ROWS - 1][4]).toBe('O');
    });
  });

  describe('combos (+50 × n)', () => {
    const dropOIntoGap = () => {
      prepareTwoLineGap(engine);
      placeActive(engine, { type: 'O', x: 0, y: BOTTOM_O_Y });
      engine.hardDrop(); // distância 0 => sem pontos de drop
    };

    it('limpezas seguidas somam bônus de combo', () => {
      const events = [];
      engine.on('linesCleared', (e) => events.push(e));

      dropOIntoGap();
      expect(engine.score).toBe(300); // Double, combo 0
      dropOIntoGap();
      expect(engine.score).toBe(300 + 350); // Double + combo 1

      expect(events.map((e) => e.combo)).toEqual([0, 1]);
      expect(engine.getSnapshot()).toMatchObject({ combo: 1, maxCombo: 1, lines: 4 });
    });

    it('peça fixada sem limpar quebra o combo, mas maxCombo continua', () => {
      dropOIntoGap();
      dropOIntoGap();
      for (let y = 0; y < TOTAL_ROWS; y++) engine.board[y] = Array(10).fill(null);
      placeActive(engine, { type: 'O', x: 4, y: BOTTOM_O_Y });
      engine.hardDrop();
      expect(engine.getSnapshot()).toMatchObject({ combo: 0, maxCombo: 1 });

      dropOIntoGap(); // nova sequência começa do zero
      expect(engine.score).toBe(650 + 300);
    });

    it('gameOver envia maxCombo', () => {
      const events = [];
      engine.on('gameOver', (e) => events.push(e));
      dropOIntoGap();
      dropOIntoGap();
      engine.update(TIME_LIMIT_MS);
      expect(events[0]).toMatchObject({ score: 650, lines: 4, maxCombo: 1, reason: EndReason.TIME_UP });
    });
  });
});

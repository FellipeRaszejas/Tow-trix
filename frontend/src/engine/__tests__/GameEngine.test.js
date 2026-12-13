import { beforeEach, describe, expect, it } from 'vitest';
import { GameEngine } from '../GameEngine.js';
import {
  EndReason,
  GRAVITY_START_MS,
  GameStatus,
  HIDDEN_ROWS,
  TOTAL_ROWS,
} from '../constants.js';
import { getCells } from '../tetrominoes.js';

// Coloca uma peça conhecida como ativa (setup de teste, sem mocks).
const setActive = (engine, piece) => {
  engine.active = { rotation: 0, ...piece };
};

describe('GameEngine', () => {
  let engine;

  beforeEach(() => {
    engine = new GameEngine({ seed: 7 });
  });

  it('começa em READY e vai para PLAYING com uma peça ativa', () => {
    expect(engine.getSnapshot().status).toBe(GameStatus.READY);
    engine.start();
    const snap = engine.getSnapshot();
    expect(snap.status).toBe(GameStatus.PLAYING);
    expect(engine.active).not.toBeNull();
    expect(snap.nextQueue).toHaveLength(3);
    snap.nextQueue.forEach((type) => expect(type).toMatch(/^[IOTSZJL]$/));
  });

  it('mesma seed gera a mesma ordem de peças', () => {
    const other = new GameEngine({ seed: 7 });
    engine.start();
    other.start();
    expect(engine.active.type).toBe(other.active.type);
    expect(engine.nextQueue).toEqual(other.nextQueue);
  });

  it('peça nasce com a parte de baixo na primeira linha visível', () => {
    engine.start();
    const lowest = Math.max(...getCells(engine.active).map((c) => c.y));
    expect(lowest).toBe(HIDDEN_ROWS);
  });

  it('gravity desce a peça 1 linha por intervalo (~1 s no início da partida)', () => {
    engine.start();
    const y = engine.active.y;
    engine.update(GRAVITY_START_MS / 2);
    expect(engine.active.y).toBe(y);
    engine.update(GRAVITY_START_MS / 2);
    expect(engine.active.y).toBe(y + 1);
  });

  it('pausa congela a gravity', () => {
    engine.start();
    const y = engine.active.y;
    engine.togglePause();
    engine.update(GRAVITY_START_MS * 3);
    expect(engine.active.y).toBe(y);
    expect(engine.getSnapshot().status).toBe(GameStatus.PAUSED);
    engine.togglePause();
    expect(engine.getSnapshot().status).toBe(GameStatus.PLAYING);
  });

  it('não atravessa a parede esquerda', () => {
    engine.start();
    for (let i = 0; i < 20; i++) engine.moveLeft();
    expect(Math.min(...getCells(engine.active).map((c) => c.x))).toBe(0);
    expect(engine.moveLeft()).toBe(false);
  });

  it('soft drop desce 1 linha e soma 1 ponto', () => {
    engine.start();
    const y = engine.active.y;
    engine.softDrop();
    expect(engine.active.y).toBe(y + 1);
    expect(engine.score).toBe(1);
  });

  it('hard drop leva a peça ao fundo, soma 2 pontos por célula e fixa', () => {
    engine.start();
    setActive(engine, { type: 'O', x: 4, y: HIDDEN_ROWS - 1 });
    const distance = engine.hardDrop();
    expect(distance).toBe(TOTAL_ROWS - 2 - (HIDDEN_ROWS - 1));
    expect(engine.score).toBe(distance * 2);
    expect(engine.board[TOTAL_ROWS - 1][4]).toBe('O');
    expect(engine.board[TOTAL_ROWS - 1][5]).toBe('O');
  });

  it('wall kick: T girando encostada na parede direita é empurrada para dentro', () => {
    engine.start();
    // T no estado L (3) com a coluna vazia à direita fora do tabuleiro
    setActive(engine, { type: 'T', rotation: 3, x: 8, y: 6 });
    expect(engine.rotateCounterClockwise()).toBe(true);
    expect(getCells(engine.active).every((c) => c.x >= 0 && c.x < 10)).toBe(true);
  });

  it('peça O não sofre kick e continua no lugar ao girar', () => {
    engine.start();
    setActive(engine, { type: 'O', x: 4, y: 5 });
    expect(engine.rotateClockwise()).toBe(true);
    expect(engine.active.x).toBe(4);
    expect(engine.active.y).toBe(5);
  });

  it.each([
    [1, 100],
    [2, 300],
    [3, 500],
    [4, 800],
  ])('limpar %i linha(s) soma %i pontos e emite linesCleared', (count, points) => {
    engine.start();
    // Preenche as últimas `count` linhas deixando só a coluna 0 vazia.
    for (let i = 0; i < count; i++) {
      engine.board[TOTAL_ROWS - 1 - i] = [null, ...Array(9).fill('J')];
    }
    const events = [];
    engine.on('linesCleared', (e) => events.push(e));
    // I vertical (rotação R ocupa a coluna x+2) cai na coluna 0.
    setActive(engine, { type: 'I', rotation: 1, x: -2, y: TOTAL_ROWS - 4 }); // já no fundo: hard drop = 0 pontos
    engine.hardDrop();
    expect(engine.lines).toBe(count);
    expect(engine.score).toBe(points);
    expect(events).toHaveLength(1);
    expect(events[0].count).toBe(count);
    // conteúdo das linhas removidas, para as partículas (Sprint 5)
    expect(events[0].clearedCells).toHaveLength(count);
    expect(events[0].clearedCells[0].types).toEqual(['I', ...Array(9).fill('J')]);
  });

  it('game over (block out) quando a peça nova nasce em cima de blocos', () => {
    engine.start();
    for (let y = 0; y < TOTAL_ROWS; y++) engine.board[y] = Array(10).fill(null);
    engine.board[HIDDEN_ROWS][4] = 'Z';
    engine.board[HIDDEN_ROWS][5] = 'Z';
    engine.board[HIDDEN_ROWS][3] = 'Z';
    engine.board[HIDDEN_ROWS][6] = 'Z';
    const events = [];
    engine.on('gameOver', (e) => events.push(e));
    engine.spawn();
    expect(engine.getSnapshot().status).toBe(GameStatus.GAME_OVER);
    expect(events).toEqual([
      { score: 0, lines: 0, maxCombo: 0, piecesPlaced: 0, holdsUsed: 0, durationMs: 0, reason: EndReason.BLOCK_OUT },
    ]);
  });

  it('comandos são ignorados fora de PLAYING', () => {
    expect(engine.moveLeft()).toBe(false);
    expect(engine.hardDrop()).toBe(0);
    engine.start();
    engine.togglePause();
    expect(engine.rotateClockwise()).toBe(false);
  });

  it('start depois de GAME_OVER reinicia a partida', () => {
    engine.start();
    engine.score = 999;
    engine.endGame(EndReason.TIME_UP);
    engine.start();
    expect(engine.score).toBe(0);
    expect(engine.getSnapshot().status).toBe(GameStatus.PLAYING);
  });

  it('snapshot expõe só as 15 linhas visíveis e é uma cópia', () => {
    engine.start();
    const snap = engine.getSnapshot();
    expect(snap.board).toHaveLength(15);
    snap.board[14][0] = 'X';
    expect(engine.board[TOTAL_ROWS - 1][0]).toBeNull();
  });
});

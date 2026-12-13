import { beforeEach, describe, expect, it } from 'vitest';
import { InputController, SOFT_DROP_REPEAT_MS } from '../InputController.js';
import { GameEngine } from '../../engine/GameEngine.js';
import { EndReason, GameStatus, HIDDEN_ROWS, TOTAL_ROWS } from '../../engine/constants.js';

// Testes com o GameEngine REAL: o controller manda comandos e conferimos onde a peça foi parar.
const DAS = 170;
const ARR = 50;
const STEP = 1000 / 60;

const advance = (engine, controller, ms) => {
  for (let t = 0; t < ms; t += STEP) {
    const dt = Math.min(STEP, ms - t);
    controller.update(dt);
    engine.update(dt);
  }
};

describe('InputController (DAS/ARR) com o engine real', () => {
  let engine;
  let controller;
  let startX;

  beforeEach(() => {
    engine = new GameEngine({ seed: 5 });
    engine.start();
    for (let y = 0; y < TOTAL_ROWS; y++) engine.board[y] = Array(10).fill(null);
    // O no meio do tabuleiro (colunas 4-5), alto o bastante para não encostar durante o teste
    engine.active = { type: 'O', rotation: 0, x: 4, y: HIDDEN_ROWS };
    engine.lowestY = engine.active.y;
    startX = engine.active.x;
    controller = new InputController(engine, { das: DAS, arr: ARR });
  });

  it('toque rápido move só 1 coluna', () => {
    controller.press('moveLeft');
    advance(engine, controller, 100);
    controller.release('moveLeft');
    advance(engine, controller, 300);
    expect(engine.active.x).toBe(startX - 1);
  });

  it('segurando: move 1, espera o DAS e então desliza a cada ARR', () => {
    controller.press('moveLeft');
    expect(engine.active.x).toBe(startX - 1);
    advance(engine, controller, DAS - 1);
    expect(engine.active.x).toBe(startX - 1); // ainda no atraso
    advance(engine, controller, 1);
    expect(engine.active.x).toBe(startX - 2); // DAS terminou: 1º passo automático
    advance(engine, controller, ARR);
    expect(engine.active.x).toBe(startX - 3);
  });

  it('para na parede', () => {
    controller.press('moveLeft');
    advance(engine, controller, 2000);
    expect(engine.active.x).toBe(0);
  });

  it('ARR 0 vai direto até a parede assim que o DAS termina', () => {
    controller.setHandling({ das: DAS, arr: 0 });
    controller.press('moveRight');
    advance(engine, controller, DAS);
    expect(engine.active.x).toBe(8); // O ocupa 2 colunas: x máximo = 8
  });

  it('a última direção apertada vence; soltar volta para a outra com DAS zerado', () => {
    controller.press('moveLeft'); // x-1
    controller.press('moveRight'); // x (volta)
    expect(engine.active.x).toBe(startX);
    controller.release('moveRight');
    advance(engine, controller, DAS - 20);
    expect(engine.active.x).toBe(startX); // esquerda voltou a valer, mas o DAS recomeçou
    advance(engine, controller, 20);
    expect(engine.active.x).toBe(startX - 1);
  });

  it('repetição do sistema operacional (keydown repetido) é ignorada', () => {
    controller.press('hardDrop');
    const placed = engine.piecesPlaced;
    controller.press('hardDrop');
    controller.press('hardDrop');
    expect(engine.piecesPlaced).toBe(placed);
    controller.release('hardDrop');
    controller.press('hardDrop');
    expect(engine.piecesPlaced).toBe(placed + 1);
  });

  it('soft drop segurado repete a cada SOFT_DROP_REPEAT_MS', () => {
    const y = engine.active.y;
    controller.press('softDrop'); // 1 linha na hora
    advance(engine, controller, SOFT_DROP_REPEAT_MS * 3 + 5); // +5: folga para o passo fixo de 16,7 ms
    expect(engine.active.y).toBeGreaterThanOrEqual(y + 4);
  });

  it('releaseAll para o deslize', () => {
    controller.press('moveLeft');
    controller.releaseAll();
    advance(engine, controller, 1000);
    expect(engine.active.x).toBe(startX - 1);
  });

  it('com o jogo pausado, os comandos não mexem a peça', () => {
    engine.togglePause();
    controller.press('moveLeft');
    advance(engine, controller, 1000);
    expect(engine.active.x).toBe(startX);
  });
});

describe('GameEngine.quit (RF19)', () => {
  it('encerra com QUIT a partir de PLAYING ou PAUSED e emite gameOver', () => {
    const engine = new GameEngine({ seed: 1 });
    engine.start();
    engine.hardDrop();
    engine.togglePause();
    const events = [];
    engine.on('gameOver', (e) => events.push(e));
    expect(engine.quit()).toBe(true);
    expect(engine.getSnapshot().status).toBe(GameStatus.GAME_OVER);
    expect(events[0]).toMatchObject({ reason: EndReason.QUIT, piecesPlaced: 1 });
  });

  it('não faz nada fora de partida', () => {
    const engine = new GameEngine({ seed: 1 });
    expect(engine.quit()).toBe(false);
  });
});

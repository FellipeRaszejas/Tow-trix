// Regras fixas do jogo. Nada aqui depende de DOM, Canvas ou React.

export const BOARD_COLS = 10;
export const VISIBLE_ROWS = 15;
// Linhas escondidas acima da área visível: é onde a peça nasce (spawn zone).
export const HIDDEN_ROWS = 2;
export const TOTAL_ROWS = VISIBLE_ROWS + HIDDEN_ROWS;

// Sprint 1: gravity fixa. A curva ligada ao timer entra na Sprint 2.
export const GRAVITY_MS = 1000;

// Pontuação aprovada no planejamento.
export const LINE_CLEAR_POINTS = Object.freeze({ 1: 100, 2: 300, 3: 500, 4: 800 });
export const SOFT_DROP_POINTS_PER_CELL = 1;
export const HARD_DROP_POINTS_PER_CELL = 2;

// Estados da máquina de estados do GameEngine.
export const GameStatus = Object.freeze({
  READY: 'READY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
});

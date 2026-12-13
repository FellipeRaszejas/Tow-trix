// Regras fixas do jogo. Nada aqui depende de DOM, Canvas ou React.

export const BOARD_COLS = 10;
export const VISIBLE_ROWS = 15;
// Linhas escondidas acima da área visível: é onde a peça nasce (spawn zone).
export const HIDDEN_ROWS = 2;
export const TOTAL_ROWS = VISIBLE_ROWS + HIDDEN_ROWS;

// [1] Modo infinito contra o relógio (RF08): duração da partida.
export const TIME_LIMIT_MS = 120_000;

// [2] Curva de gravity: o intervalo entre quedas cai linearmente de START a END ao longo do TIME_LIMIT_MS.
export const GRAVITY_START_MS = 1000;
export const GRAVITY_END_MS = 100;

// [3] Lock delay: tempo que a peça espera encostada antes de fixar.
// Cada movimento/rotação bem-sucedido reinicia o tempo, até MAX_LOCK_RESETS vezes (regra "move reset" da Guideline).
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;

// [4] Pontuação aprovada no planejamento.
export const LINE_CLEAR_POINTS = Object.freeze({ 1: 100, 2: 300, 3: 500, 4: 800 });
export const SOFT_DROP_POINTS_PER_CELL = 1;
export const HARD_DROP_POINTS_PER_CELL = 2;
// Combo n (n-ésima limpeza seguida, começando em 1 na segunda) vale COMBO_BONUS * n.
export const COMBO_BONUS = 50;

// [5] Fila de próximas peças (RF03) exibida ao jogador.
export const NEXT_QUEUE_SIZE = 3;

// Estados da máquina de estados do GameEngine.
export const GameStatus = Object.freeze({
  READY: 'READY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
});

// Motivos de fim de jogo (RF10).
export const EndReason = Object.freeze({
  TIME_UP: 'TIME_UP', // cronômetro zerou
  BLOCK_OUT: 'BLOCK_OUT', // peça nova nasceu em cima de blocos
  LOCK_OUT: 'LOCK_OUT', // peça fixada inteira acima da área visível
  QUIT: 'QUIT', // jogador encerrou ou reiniciou pelo menu de pausa (RF19)
});

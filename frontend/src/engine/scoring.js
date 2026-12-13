import {
  COMBO_BONUS,
  GRAVITY_END_MS,
  GRAVITY_START_MS,
  LINE_CLEAR_POINTS,
  TIME_LIMIT_MS,
} from './constants.js';

// Funções puras de regra: fáceis de testar e de ajustar o balanceamento sem mexer no engine.

// [2] Intervalo de gravity (ms por linha) para o tempo já jogado.
// 0 s => 1000 ms; 120 s => 100 ms; no meio, interpolação linear.
export function gravityIntervalAt(elapsedMs) {
  const progress = Math.min(Math.max(elapsedMs / TIME_LIMIT_MS, 0), 1);
  return GRAVITY_START_MS - (GRAVITY_START_MS - GRAVITY_END_MS) * progress;
}

// [4] Pontos de uma limpeza: base pela quantidade de linhas + bônus de combo.
// combo = 0 na primeira limpeza de uma sequência; 1 na segunda seguida; e assim por diante.
export function lineClearScore(linesCleared, combo) {
  const base = LINE_CLEAR_POINTS[linesCleared];
  if (base === undefined) throw new Error(`Quantidade de linhas inválida: ${linesCleared}`);
  return base + COMBO_BONUS * Math.max(combo, 0);
}

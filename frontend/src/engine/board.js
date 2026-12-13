import { BOARD_COLS, TOTAL_ROWS } from './constants.js';
import { getCells } from './tetrominoes.js';

// Matriz de ocupação: board[y][x] = null (vazio) ou o tipo da peça ('T', 'I'...).
// y = 0 é o topo (incluindo as linhas escondidas).
export function createBoard(cols = BOARD_COLS, rows = TOTAL_ROWS) {
  return Array.from({ length: rows }, () => Array(cols).fill(null));
}

// A peça cabe nessa posição? Valida bordas e sobreposição com blocos fixados.
export function isValidPosition(board, piece) {
  return getCells(piece).every(
    ({ x, y }) => x >= 0 && x < board[0].length && y >= 0 && y < board.length && board[y][x] === null,
  );
}

// Fixa a peça no tabuleiro. Retorna um NOVO board (não altera o original).
export function lockPiece(board, piece) {
  const next = board.map((row) => [...row]);
  for (const { x, y } of getCells(piece)) next[y][x] = piece.type;
  return next;
}

// Remove linhas completas e desce as de cima.
// Retorna o novo board e os índices das linhas removidas (para efeitos visuais).
export function clearFullLines(board) {
  const clearedRows = [];
  const remaining = [];
  board.forEach((row, y) => {
    if (row.every((cell) => cell !== null)) clearedRows.push(y);
    else remaining.push(row);
  });
  const emptyRows = Array.from({ length: clearedRows.length }, () => Array(board[0].length).fill(null));
  return { board: [...emptyRows, ...remaining], clearedRows };
}

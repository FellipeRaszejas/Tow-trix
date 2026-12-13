import { describe, expect, it } from 'vitest';
import { clearFullLines, createBoard, isValidPosition, lockPiece } from '../board.js';
import { BOARD_COLS, TOTAL_ROWS } from '../constants.js';

const fillRow = (board, y, type = 'I') => {
  board[y] = Array(board[0].length).fill(type);
};

describe('board', () => {
  it('cria 10 colunas x 17 linhas (15 visíveis + 2 escondidas), todas vazias', () => {
    const board = createBoard();
    expect(board).toHaveLength(TOTAL_ROWS);
    expect(TOTAL_ROWS).toBe(17);
    expect(board.every((row) => row.length === BOARD_COLS && row.every((c) => c === null))).toBe(true);
  });

  describe('isValidPosition', () => {
    const board = createBoard();

    it('aceita peça dentro do tabuleiro', () => {
      expect(isValidPosition(board, { type: 'O', rotation: 0, x: 0, y: 0 })).toBe(true);
    });

    it.each([
      ['esquerda', -1, 0],
      ['direita', 9, 0],
      ['fundo', 0, TOTAL_ROWS - 1],
      ['topo', 0, -1],
    ])('rejeita peça fora da borda (%s)', (_, x, y) => {
      expect(isValidPosition(board, { type: 'O', rotation: 0, x, y })).toBe(false);
    });

    it('rejeita sobreposição com bloco fixado', () => {
      const occupied = createBoard();
      occupied[1][1] = 'T';
      expect(isValidPosition(occupied, { type: 'O', rotation: 0, x: 0, y: 0 })).toBe(false);
    });
  });

  it('lockPiece grava o tipo da peça sem alterar o board original', () => {
    const board = createBoard();
    const locked = lockPiece(board, { type: 'O', rotation: 0, x: 4, y: 15 });
    expect(locked[15][4]).toBe('O');
    expect(locked[16][5]).toBe('O');
    expect(board[15][4]).toBeNull();
  });

  describe('clearFullLines', () => {
    it('não muda nada quando não há linha completa', () => {
      const board = createBoard();
      board[16][0] = 'T';
      const result = clearFullLines(board);
      expect(result.clearedRows).toEqual([]);
      expect(result.board).toEqual(board);
    });

    it('remove linhas completas e desce as de cima', () => {
      const board = createBoard();
      fillRow(board, 16);
      fillRow(board, 15);
      board[14][3] = 'Z';
      const result = clearFullLines(board);
      expect(result.clearedRows).toEqual([15, 16]);
      expect(result.board[16][3]).toBe('Z');
      expect(result.board).toHaveLength(TOTAL_ROWS);
      expect(result.board[0].every((c) => c === null)).toBe(true);
    });

    it('remove linhas não consecutivas', () => {
      const board = createBoard();
      fillRow(board, 16);
      board[15][0] = 'S';
      fillRow(board, 14);
      const result = clearFullLines(board);
      expect(result.clearedRows).toEqual([14, 16]);
      expect(result.board[16][0]).toBe('S');
    });
  });
});

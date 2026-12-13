import { describe, expect, it } from 'vitest';
import { PIECE_TYPES, getCells, getShape, rotateClockwise } from '../tetrominoes.js';

describe('tetrominoes', () => {
  it('tem as 7 peças clássicas', () => {
    expect(PIECE_TYPES).toEqual(['I', 'O', 'T', 'S', 'Z', 'J', 'L']);
  });

  it.each(PIECE_TYPES)('peça %s tem exatamente 4 minos em todas as rotações', (type) => {
    for (let rotation = 0; rotation < 4; rotation++) {
      expect(getCells({ type, rotation, x: 0, y: 0 })).toHaveLength(4);
    }
  });

  it('rotateClockwise gira 90° no sentido horário', () => {
    expect(rotateClockwise([[1, 2], [3, 4]])).toEqual([[3, 1], [4, 2]]);
  });

  it('4 rotações voltam ao estado inicial', () => {
    expect(getShape('T', 4)).toEqual(getShape('T', 0));
    expect(getShape('T', -1)).toEqual(getShape('T', 3));
  });

  it('estado R da peça I é a coluna 2 vertical (padrão SRS)', () => {
    expect(getCells({ type: 'I', rotation: 1, x: 0, y: 0 })).toEqual([
      { x: 2, y: 0 }, { x: 2, y: 1 }, { x: 2, y: 2 }, { x: 2, y: 3 },
    ]);
  });

  it('tipo desconhecido gera erro', () => {
    expect(() => getShape('X', 0)).toThrow('Tipo de peça desconhecido');
  });
});

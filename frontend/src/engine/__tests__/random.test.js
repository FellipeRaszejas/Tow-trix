import { describe, expect, it } from 'vitest';
import { createBag, createRng } from '../random.js';
import { PIECE_TYPES } from '../tetrominoes.js';

describe('random', () => {
  it('mesma seed gera a mesma sequência', () => {
    const a = createRng(42);
    const b = createRng(42);
    expect(Array.from({ length: 5 }, a)).toEqual(Array.from({ length: 5 }, b));
  });

  it('valores ficam em [0, 1)', () => {
    const rng = createRng(1);
    for (let i = 0; i < 1000; i++) {
      const value = rng();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('7-bag: cada bloco de 7 peças contém as 7 peças sem repetir', () => {
    const next = createBag(createRng(123));
    for (let bag = 0; bag < 10; bag++) {
      const pieces = Array.from({ length: 7 }, next);
      expect([...pieces].sort()).toEqual([...PIECE_TYPES].sort());
    }
  });
});

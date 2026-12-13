import { PIECE_TYPES } from './tetrominoes.js';

// RNG com seed (mulberry32). Mesma seed => mesma sequência de peças.
// Isso deixa o engine determinístico: testável sem mocks e pronto para replay.
export function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 7-bag: as 7 peças saem sem repetição, embaralhadas (Fisher–Yates);
// quando o saco esvazia, um novo é embaralhado.
export function createBag(rng) {
  let bag = [];

  function refill() {
    bag = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  }

  return function nextPiece() {
    if (bag.length === 0) refill();
    return bag.pop();
  };
}

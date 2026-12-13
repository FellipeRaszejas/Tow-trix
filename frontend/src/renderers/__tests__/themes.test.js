import { describe, expect, it } from 'vitest';
import { THEMES, THEME_IDS, getTheme } from '../themes.js';
import { PIECE_PATTERNS } from '../patterns.js';
import { shade } from '../drawMino.js';
import { PIECE_TYPES } from '../../engine/tetrominoes.js';

describe('temas (RF13)', () => {
  it('existem os 3 temas do documento', () => {
    expect(THEME_IDS).toEqual(['neonDark', 'cyber', 'minimal']);
  });

  it.each(THEME_IDS)('tema %s tem cor para as 7 peças, todas diferentes', (id) => {
    const colors = PIECE_TYPES.map((type) => THEMES[id].pieces[type]);
    colors.forEach((c) => expect(c).toMatch(/^#[0-9a-f]{6}$/i));
    expect(new Set(colors).size).toBe(7);
  });

  it('tema desconhecido cai no Neon Dark', () => {
    expect(getTheme('xyz').id).toBe('neonDark');
  });

  it('shade escurece e clareia', () => {
    expect(shade('#808080', -1)).toBe('rgb(0, 0, 0)');
    expect(shade('#808080', 1)).toBe('rgb(255, 255, 255)');
  });
});

describe('padrões de daltonismo (RF14)', () => {
  it('cada uma das 7 peças tem um padrão diferente', () => {
    const patterns = PIECE_TYPES.map((type) => PIECE_PATTERNS[type]);
    expect(patterns.every(Boolean)).toBe(true);
    expect(new Set(patterns).size).toBe(7);
  });
});

// Temas visuais (RF13). Cada tema define as cores do canvas e o estilo do mino.
// As cores da interface (painéis, botões) ficam no CSS, em [data-theme="<id>"] (index.css).
//
// minoStyle:
//   'neon'   -> centro luminescente, borda escura e contorno com glow (padrão do documento)
//   'cyber'  -> bloco sólido com gradiente diagonal, chanfro claro e linhas de scan
//   'flat'   -> cor chapada com cantos arredondados, sem glow (Minimal)

export const NEON_DARK = Object.freeze({
  id: 'neonDark',
  name: 'Neon Dark',
  minoStyle: 'neon',
  background: '#07070d',
  gridLine: 'rgba(255, 255, 255, 0.05)',
  flash: '#ffffff',
  accent: '#00f0ff',
  patternInk: 'rgba(0, 0, 0, 0.6)',
  pieces: Object.freeze({
    I: '#00f0ff',
    O: '#ffe600',
    T: '#b44cff',
    S: '#39ff14',
    Z: '#ff2d55',
    J: '#2d7dff',
    L: '#ff8c1a',
  }),
});

export const CYBER = Object.freeze({
  id: 'cyber',
  name: 'Cyber',
  minoStyle: 'cyber',
  background: '#0d0221',
  gridLine: 'rgba(255, 0, 200, 0.10)',
  flash: '#fdfd96',
  accent: '#ff00c8',
  patternInk: 'rgba(13, 2, 33, 0.65)',
  pieces: Object.freeze({
    I: '#00e5ff',
    O: '#f9f871',
    T: '#ff00c8',
    S: '#00ff9f',
    Z: '#ff3864',
    J: '#7b61ff',
    L: '#ffb400',
  }),
});

export const MINIMAL = Object.freeze({
  id: 'minimal',
  name: 'Minimal',
  minoStyle: 'flat',
  background: '#f4f4f0',
  gridLine: 'rgba(0, 0, 0, 0.06)',
  flash: '#1a1a1a',
  accent: '#1a1a1a',
  patternInk: 'rgba(255, 255, 255, 0.85)',
  pieces: Object.freeze({
    I: '#4a90a4',
    O: '#d4a72c',
    T: '#8e6c8a',
    S: '#6a994e',
    Z: '#bc4b51',
    J: '#3d5a80',
    L: '#e07a5f',
  }),
});

export const THEMES = Object.freeze({ neonDark: NEON_DARK, cyber: CYBER, minimal: MINIMAL });
export const THEME_IDS = Object.freeze(Object.keys(THEMES));
export const DEFAULT_THEME_ID = NEON_DARK.id;

export function getTheme(id) {
  return THEMES[id] ?? NEON_DARK;
}

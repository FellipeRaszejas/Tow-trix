import { ACTION_IDS, DEFAULT_BINDINGS, RESERVED_CODES } from './keyboard.js';
import { DEFAULT_THEME_ID, THEME_IDS } from '../renderers/themes.js';

// Configurações do jogador salvas no navegador (localStorage), como pede o documento.
// parseSettings/serializeSettings são funções puras (testáveis); load/save só fazem a ponte com o storage.

export const SETTINGS_STORAGE_KEY = 'towtrix.settings';
export const SETTINGS_VERSION = 1;

// DAS: atraso até a peça começar a deslizar sozinha. ARR: intervalo entre cada passo do deslize.
// ARR = 0 significa "vai direto até a parede".
export const HANDLING_LIMITS = Object.freeze({
  das: { min: 50, max: 500, step: 10 },
  arr: { min: 0, max: 200, step: 5 },
});

export const DEFAULT_SETTINGS = Object.freeze({
  version: SETTINGS_VERSION,
  bindings: DEFAULT_BINDINGS,
  handling: Object.freeze({ das: 170, arr: 50 }),
  // Sprint 5: tema (RF13), padrões de daltonismo (RF14) e partículas (RF12).
  visual: Object.freeze({ theme: DEFAULT_THEME_ID, patterns: false, particles: true }),
});

// Campos visuais ausentes (configuração salva antes da Sprint 5) ou inválidos voltam ao padrão,
// sem apagar as teclas que o jogador já tinha configurado.
function sanitizeVisual(raw) {
  const defaults = DEFAULT_SETTINGS.visual;
  return {
    theme: THEME_IDS.includes(raw?.theme) ? raw.theme : defaults.theme,
    patterns: typeof raw?.patterns === 'boolean' ? raw.patterns : defaults.patterns,
    particles: typeof raw?.particles === 'boolean' ? raw.particles : defaults.particles,
  };
}

function clampInt(value, { min, max }, fallback) {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(Math.max(Math.round(value), min), max);
}

// Valida bindings vindos de fora: ignora ações desconhecidas, teclas reservadas e duplicadas;
// ação sem nenhuma tecla válida volta ao padrão.
function sanitizeBindings(raw) {
  const used = new Set();
  const result = {};
  for (const id of ACTION_IDS) {
    const keys = Array.isArray(raw?.[id]) ? raw[id] : [];
    result[id] = keys.filter(
      (code) => typeof code === 'string' && code.length > 0 && code.length <= 32 && !RESERVED_CODES.includes(code) && !used.has(code),
    );
    result[id].forEach((code) => used.add(code));
  }
  // 2ª passada: ação vazia recebe as teclas padrão que ainda estão livres
  for (const id of ACTION_IDS) {
    if (result[id].length === 0) {
      result[id] = DEFAULT_BINDINGS[id].filter((code) => !used.has(code));
      result[id].forEach((code) => used.add(code));
    }
  }
  return result;
}

// Texto salvo (ou null) -> configurações válidas. Nunca lança erro: dado ruim vira padrão.
export function parseSettings(text) {
  if (!text) return structuredClone(DEFAULT_SETTINGS);
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
  if (raw?.version !== SETTINGS_VERSION) return structuredClone(DEFAULT_SETTINGS);
  return {
    version: SETTINGS_VERSION,
    bindings: sanitizeBindings(raw.bindings),
    handling: {
      das: clampInt(raw.handling?.das, HANDLING_LIMITS.das, DEFAULT_SETTINGS.handling.das),
      arr: clampInt(raw.handling?.arr, HANDLING_LIMITS.arr, DEFAULT_SETTINGS.handling.arr),
    },
    visual: sanitizeVisual(raw.visual),
  };
}

export function serializeSettings(settings) {
  return JSON.stringify({
    version: SETTINGS_VERSION,
    bindings: settings.bindings,
    handling: settings.handling,
    visual: settings.visual,
  });
}

// localStorage pode lançar erro (modo privado, cota cheia, bloqueado): nesse caso o jogo segue com o que tem.
export function loadSettings() {
  try {
    return parseSettings(window.localStorage.getItem(SETTINGS_STORAGE_KEY));
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

export function saveSettings(settings) {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, serializeSettings(settings));
    return true;
  } catch {
    return false;
  }
}

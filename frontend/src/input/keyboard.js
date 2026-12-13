// Ações de teclado, teclas padrão e nomes legíveis das teclas.
// Usa event.code (posição física da tecla): WASD funciona igual em teclado ABNT2 e US.

// Ordem = ordem de exibição na tela de controles.
export const ACTIONS = Object.freeze([
  { id: 'moveLeft', label: 'Mover para a esquerda' },
  { id: 'moveRight', label: 'Mover para a direita' },
  { id: 'softDrop', label: 'Soft drop' },
  { id: 'hardDrop', label: 'Hard drop' },
  { id: 'rotateClockwise', label: 'Girar ↻ (horário)' },
  { id: 'rotateCounterClockwise', label: 'Girar ↺ (anti-horário)' },
  { id: 'hold', label: 'Hold' },
  { id: 'togglePause', label: 'Pausar / continuar' },
  { id: 'toggleFullscreen', label: 'Tela cheia' },
  { id: 'start', label: 'Iniciar / jogar de novo' },
]);

export const ACTION_IDS = Object.freeze(ACTIONS.map((a) => a.id));

export const DEFAULT_BINDINGS = Object.freeze({
  moveLeft: ['ArrowLeft', 'KeyA'],
  moveRight: ['ArrowRight', 'KeyD'],
  softDrop: ['ArrowDown', 'KeyS'],
  hardDrop: ['Space'],
  rotateClockwise: ['ArrowUp', 'KeyW'],
  rotateCounterClockwise: ['KeyZ'],
  hold: ['KeyC', 'ShiftLeft', 'ShiftRight'],
  togglePause: ['KeyP'],
  toggleFullscreen: ['KeyF'],
  start: ['Enter'],
});

// Teclas que não podem ser atribuídas pela tela de controles:
// Escape cancela a captura (e sai da tela cheia no navegador); Tab é navegação por teclado (acessibilidade).
export const RESERVED_CODES = Object.freeze(['Escape', 'Tab']);

// Teclas fixas, fora do remapeamento: Esc sempre pausa/continua.
export const FIXED_BINDINGS = Object.freeze({ Escape: 'togglePause' });

// Procura qual ação está ligada a uma tecla. Retorna null se nenhuma.
export function actionForKey(bindings, code) {
  if (FIXED_BINDINGS[code]) return FIXED_BINDINGS[code];
  for (const id of ACTION_IDS) {
    if (bindings[id]?.includes(code)) return id;
  }
  return null;
}

// Liga uma tecla a uma ação. Se a tecla estava em outra ação, sai de lá (uma tecla = uma ação).
// Retorna um NOVO objeto de bindings.
export function assignKey(bindings, actionId, code) {
  if (!ACTION_IDS.includes(actionId)) throw new Error(`Ação desconhecida: ${actionId}`);
  if (RESERVED_CODES.includes(code)) throw new Error(`Tecla reservada: ${code}`);
  const next = {};
  for (const id of ACTION_IDS) next[id] = (bindings[id] ?? []).filter((c) => c !== code);
  if (!next[actionId].includes(code)) next[actionId] = [...next[actionId], code];
  return next;
}

// Remove uma tecla de uma ação, mas nunca deixa a ação sem nenhuma tecla.
export function removeKey(bindings, actionId, code) {
  const keys = bindings[actionId] ?? [];
  if (keys.length <= 1) return bindings;
  return { ...bindings, [actionId]: keys.filter((c) => c !== code) };
}

const SPECIAL_LABELS = {
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Space: 'Espaço',
  Enter: 'Enter',
  Escape: 'Esc',
  ShiftLeft: 'Shift esq.',
  ShiftRight: 'Shift dir.',
  ControlLeft: 'Ctrl esq.',
  ControlRight: 'Ctrl dir.',
  AltLeft: 'Alt',
  AltRight: 'AltGr',
  Backspace: '⌫',
  IntlBackslash: '\\',
};

// 'KeyA' -> 'A', 'Digit1' -> '1', 'Numpad4' -> 'Num 4', 'ArrowLeft' -> '←'
export function keyLabel(code) {
  if (SPECIAL_LABELS[code]) return SPECIAL_LABELS[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num ${code.slice(6)}`;
  return code;
}

// Mapeamento tecla -> ação do jogo. Usa event.code (posição física da tecla),
// então WASD funciona igual em teclado ABNT2 e US.
// Remapeamento pelo usuário e DAS/ARR entram na sprint de input.
export const KEY_BINDINGS = Object.freeze({
  ArrowLeft: 'moveLeft',
  KeyA: 'moveLeft',
  ArrowRight: 'moveRight',
  KeyD: 'moveRight',
  ArrowDown: 'softDrop',
  KeyS: 'softDrop',
  ArrowUp: 'rotateClockwise',
  KeyW: 'rotateClockwise',
  KeyZ: 'rotateCounterClockwise',
  Space: 'hardDrop',
  KeyC: 'hold',
  ShiftLeft: 'hold',
  ShiftRight: 'hold',
  KeyP: 'togglePause',
  Escape: 'togglePause',
  Enter: 'start',
});

export function actionForKey(code) {
  return KEY_BINDINGS[code] ?? null;
}

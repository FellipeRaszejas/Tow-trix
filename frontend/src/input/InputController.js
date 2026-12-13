// Transforma "tecla apertada / solta" em comandos do jogo, com DAS e ARR.
// Não conhece DOM: recebe ações (press/release) e o tempo (update). Por isso é testável com o engine real.
//
// DAS (Delayed Auto Shift): ao segurar ← ou →, a peça move 1 vez, espera `das` ms e depois desliza sozinha.
// ARR (Auto Repeat Rate): durante o deslize, 1 passo a cada `arr` ms. arr = 0 => vai direto até a parede.
// Soft drop segurado repete a cada SOFT_DROP_REPEAT_MS, sem atraso inicial.

export const SOFT_DROP_REPEAT_MS = 50;
const HORIZONTAL = new Set(['moveLeft', 'moveRight']);
const SAFETY_LIMIT = 20; // ARR 0: nenhum tabuleiro tem mais de 10 colunas; evita laço infinito

export class InputController {
  // target: objeto com os métodos das ações (moveLeft, hardDrop, hold, start...)
  constructor(target, { das, arr }) {
    this.target = target;
    this.setHandling({ das, arr });
    this.held = new Set();
    this.direction = null; // ação horizontal ativa (a última apertada vence)
    this.dasElapsed = 0;
    this.arrElapsed = 0;
    this.softDropElapsed = 0;
  }

  setHandling({ das, arr }) {
    this.das = das;
    this.arr = arr;
  }

  press(action) {
    if (this.held.has(action)) return; // repetição do sistema operacional: o controller cuida disso
    this.held.add(action);

    if (HORIZONTAL.has(action)) {
      this.direction = action;
      this.dasElapsed = 0;
      this.arrElapsed = 0;
    } else if (action === 'softDrop') {
      this.softDropElapsed = 0;
    }
    this.target[action]?.();
  }

  release(action) {
    this.held.delete(action);
    if (action !== this.direction) return;
    // Soltou a direção ativa: se a oposta ainda está segurada, ela volta a valer (com DAS do zero).
    const opposite = action === 'moveLeft' ? 'moveRight' : 'moveLeft';
    this.direction = this.held.has(opposite) ? opposite : null;
    this.dasElapsed = 0;
    this.arrElapsed = 0;
  }

  // Esquece tudo que estava segurado (pausa, janela perdeu o foco, menu aberto).
  releaseAll() {
    this.held.clear();
    this.direction = null;
    this.dasElapsed = 0;
    this.arrElapsed = 0;
    this.softDropElapsed = 0;
  }

  // Chamado pelo game loop no mesmo passo fixo do engine.
  update(deltaMs) {
    this.updateHorizontal(deltaMs);
    this.updateSoftDrop(deltaMs);
  }

  updateHorizontal(deltaMs) {
    if (!this.direction) return;
    const before = this.dasElapsed;
    this.dasElapsed += deltaMs;
    if (this.dasElapsed < this.das) return;

    if (before < this.das) {
      // O DAS terminou neste passo: o 1º passo automático acontece agora.
      this.arrElapsed = this.dasElapsed - this.das;
      this.shift();
      if (this.arr === 0) return;
    } else if (this.arr === 0) {
      this.shift(); // ARR 0: continua colado na parede (ex.: um espaço abriu depois de uma limpeza)
      return;
    } else {
      this.arrElapsed += deltaMs;
    }

    while (this.arrElapsed >= this.arr) {
      this.arrElapsed -= this.arr;
      this.shift();
    }
  }

  shift() {
    if (this.arr === 0) {
      for (let i = 0; i < SAFETY_LIMIT && this.target[this.direction](); i++);
    } else {
      this.target[this.direction]();
    }
  }

  updateSoftDrop(deltaMs) {
    if (!this.held.has('softDrop')) return;
    this.softDropElapsed += deltaMs;
    while (this.softDropElapsed >= SOFT_DROP_REPEAT_MS) {
      this.softDropElapsed -= SOFT_DROP_REPEAT_MS;
      this.target.softDrop();
    }
  }
}

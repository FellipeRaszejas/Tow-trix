// Sistema de partículas (RF12). Pura simulação: sem DOM, sem Canvas.
// Coordenadas em unidades de CÉLULA do tabuleiro (o renderer multiplica pelo tamanho da célula),
// então funciona igual em qualquer resolução e servirá também para o Renderer3D.
//
// Decaimento exponencial (como pede o documento):
//   brilho(t)     = e^(-t / FADE_TAU_MS)           -> some rápido no começo e suave no fim
//   velocidade(t) = v0 * e^(-t / DRAG_TAU_MS)      -> arrasto: a partícula "freia" no ar
// Parecido com a descarga de um capacitor em RC: a cada TAU, cai para ~37% do valor.

export const FADE_TAU_MS = 220;
export const DRAG_TAU_MS = 300;
export const MAX_LIFE_MS = 1000;
export const GRAVITY = 0.000012; // células/ms²: leve queda depois da explosão
export const MAX_PARTICLES = 500; // teto de desempenho (RNF01: 60 FPS)
const MIN_ALPHA = 0.02;

export class ParticleSystem {
  constructor({ rng = Math.random, maxParticles = MAX_PARTICLES } = {}) {
    this.rng = rng;
    this.maxParticles = maxParticles;
    this.particles = [];
  }

  // Explosão em um ponto. Direção aleatória em 360°, velocidade aleatória até `speed` (células/ms).
  emitBurst({ x, y, count, color, speed = 0.012, size = 0.12 }) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) this.particles.shift(); // descarta a mais velha
      const angle = this.rng() * Math.PI * 2;
      const velocity = speed * (0.35 + this.rng() * 0.65);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        age: 0,
        alpha: 1,
        size: size * (0.6 + this.rng() * 0.8),
        color,
      });
    }
  }

  // Linha completa: faíscas ao longo de toda a linha, na cor de cada bloco removido.
  emitLineClear(rows, colorAt) {
    for (const { y, types } of rows) {
      types.forEach((type, x) => {
        this.emitBurst({ x: x + 0.5, y: y + 0.5, count: 4, color: colorAt(type), speed: 0.016 });
      });
    }
  }

  // Hard drop: poeira saindo da base da peça.
  emitHardDrop(cells, color) {
    for (const { x, y } of cells) {
      this.emitBurst({ x: x + 0.5, y: y + 1, count: 3, color, speed: 0.008, size: 0.09 });
    }
  }

  update(deltaMs) {
    const drag = Math.exp(-deltaMs / DRAG_TAU_MS);
    for (const p of this.particles) {
      p.age += deltaMs;
      p.vx *= drag;
      p.vy = p.vy * drag + GRAVITY * deltaMs;
      p.x += p.vx * deltaMs;
      p.y += p.vy * deltaMs;
      p.alpha = Math.exp(-p.age / FADE_TAU_MS);
    }
    this.particles = this.particles.filter((p) => p.age < MAX_LIFE_MS && p.alpha > MIN_ALPHA);
  }

  clear() {
    this.particles = [];
  }

  get count() {
    return this.particles.length;
  }
}

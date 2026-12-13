import { describe, expect, it } from 'vitest';
import { FADE_TAU_MS, MAX_LIFE_MS, ParticleSystem } from '../ParticleSystem.js';
import { createRng } from '../../engine/random.js';

const burst = (system, count = 10) => system.emitBurst({ x: 5, y: 5, count, color: '#fff' });

describe('ParticleSystem (RF12)', () => {
  it('emite a quantidade pedida a partir do ponto de origem', () => {
    const system = new ParticleSystem({ rng: createRng(1) });
    burst(system, 12);
    expect(system.count).toBe(12);
    system.particles.forEach((p) => expect([p.x, p.y]).toEqual([5, 5]));
  });

  it('direções aleatórias: a explosão se espalha para todos os lados', () => {
    const system = new ParticleSystem({ rng: createRng(2) });
    burst(system, 200);
    const quadrants = new Set(system.particles.map((p) => `${Math.sign(p.vx)}${Math.sign(p.vy)}`));
    expect(quadrants.size).toBe(4);
  });

  it('mesma seed => mesma explosão (determinístico, sem mock)', () => {
    const a = new ParticleSystem({ rng: createRng(9) });
    const b = new ParticleSystem({ rng: createRng(9) });
    burst(a);
    burst(b);
    expect(a.particles).toEqual(b.particles);
  });

  it('o brilho decai exponencialmente: depois de 1 TAU fica em ~37% (1/e)', () => {
    const system = new ParticleSystem({ rng: createRng(3) });
    burst(system, 1);
    system.update(FADE_TAU_MS);
    expect(system.particles[0].alpha).toBeCloseTo(Math.exp(-1), 5);
  });

  it('a velocidade cai com o arrasto', () => {
    const system = new ParticleSystem({ rng: createRng(4) });
    burst(system, 1);
    const speed = (p) => Math.hypot(p.vx, p.vy);
    const initial = speed(system.particles[0]);
    system.update(300);
    expect(speed(system.particles[0])).toBeLessThan(initial);
  });

  it('todas somem antes de MAX_LIFE_MS', () => {
    const system = new ParticleSystem({ rng: createRng(5) });
    burst(system, 50);
    for (let t = 0; t < MAX_LIFE_MS; t += 16) system.update(16);
    expect(system.count).toBe(0);
  });

  it('respeita o teto de partículas descartando as mais antigas', () => {
    const system = new ParticleSystem({ rng: createRng(6), maxParticles: 30 });
    system.emitBurst({ x: 0, y: 0, count: 20, color: 'old' });
    system.emitBurst({ x: 0, y: 0, count: 20, color: 'new' });
    expect(system.count).toBe(30);
    expect(system.particles.filter((p) => p.color === 'new')).toHaveLength(20);
  });

  it('linha completa emite faíscas na cor de cada bloco', () => {
    const system = new ParticleSystem({ rng: createRng(7) });
    const colors = { I: 'cyan', J: 'blue' };
    system.emitLineClear([{ y: 14, types: ['I', 'J', 'I', 'J', 'I', 'J', 'I', 'J', 'I', 'J'] }], (t) => colors[t]);
    expect(system.count).toBe(40);
    expect(new Set(system.particles.map((p) => p.color))).toEqual(new Set(['cyan', 'blue']));
  });
});

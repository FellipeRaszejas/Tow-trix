import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, HANDLING_LIMITS, parseSettings, serializeSettings } from '../settings.js';
import {
  ACTION_IDS,
  DEFAULT_BINDINGS,
  actionForKey,
  assignKey,
  keyLabel,
  removeKey,
} from '../keyboard.js';

describe('bindings (keyboard.js)', () => {
  it('toda ação tem pelo menos 1 tecla padrão e nenhuma tecla se repete', () => {
    const all = ACTION_IDS.flatMap((id) => DEFAULT_BINDINGS[id]);
    ACTION_IDS.forEach((id) => expect(DEFAULT_BINDINGS[id].length).toBeGreaterThan(0));
    expect(new Set(all).size).toBe(all.length);
  });

  it('actionForKey encontra a ação; Esc é fixo em pausar', () => {
    expect(actionForKey(DEFAULT_BINDINGS, 'KeyA')).toBe('moveLeft');
    expect(actionForKey(DEFAULT_BINDINGS, 'Escape')).toBe('togglePause');
    expect(actionForKey(DEFAULT_BINDINGS, 'KeyQ')).toBeNull();
  });

  it('assignKey move a tecla de uma ação para outra', () => {
    const next = assignKey(DEFAULT_BINDINGS, 'hardDrop', 'KeyA');
    expect(next.hardDrop).toEqual(['Space', 'KeyA']);
    expect(next.moveLeft).toEqual(['ArrowLeft']);
    expect(DEFAULT_BINDINGS.moveLeft).toEqual(['ArrowLeft', 'KeyA']); // original intacto
  });

  it('assignKey recusa teclas reservadas e ações desconhecidas', () => {
    expect(() => assignKey(DEFAULT_BINDINGS, 'hold', 'Tab')).toThrow('Tecla reservada');
    expect(() => assignKey(DEFAULT_BINDINGS, 'voar', 'KeyQ')).toThrow('Ação desconhecida');
  });

  it('removeKey nunca deixa uma ação sem tecla', () => {
    const one = removeKey(DEFAULT_BINDINGS, 'moveLeft', 'KeyA');
    expect(one.moveLeft).toEqual(['ArrowLeft']);
    expect(removeKey(one, 'moveLeft', 'ArrowLeft').moveLeft).toEqual(['ArrowLeft']);
  });

  it.each([
    ['KeyA', 'A'],
    ['Digit7', '7'],
    ['Numpad4', 'Num 4'],
    ['ArrowLeft', '←'],
    ['Space', 'Espaço'],
    ['F5', 'F5'],
  ])('keyLabel(%s) = %s', (code, label) => {
    expect(keyLabel(code)).toBe(label);
  });
});

describe('settings (parse/serialize)', () => {
  it('ida e volta preserva as configurações', () => {
    const custom = {
      ...DEFAULT_SETTINGS,
      bindings: assignKey(DEFAULT_BINDINGS, 'hold', 'KeyQ'),
      handling: { das: 120, arr: 0 },
      visual: { theme: 'cyber', patterns: true, particles: false },
    };
    expect(parseSettings(serializeSettings(custom))).toEqual(custom);
  });

  it.each([null, '', '{quebrado', '[]', '{"version":999}'])('valor inválido (%s) volta ao padrão', (text) => {
    expect(parseSettings(text)).toEqual(DEFAULT_SETTINGS);
  });

  it('configuração salva antes da Sprint 5 (sem visual) mantém as teclas e usa o visual padrão', () => {
    const custom = assignKey(DEFAULT_BINDINGS, 'hold', 'KeyQ');
    const text = JSON.stringify({ version: 1, bindings: custom, handling: { das: 100, arr: 20 } });
    const parsed = parseSettings(text);
    expect(parsed.bindings.hold).toContain('KeyQ');
    expect(parsed.visual).toEqual(DEFAULT_SETTINGS.visual);
  });

  it('tema desconhecido e tipos errados no visual voltam ao padrão', () => {
    const text = JSON.stringify({
      version: 1,
      bindings: DEFAULT_BINDINGS,
      handling: { das: 170, arr: 50 },
      visual: { theme: 'hacker', patterns: 'sim', particles: false },
    });
    expect(parseSettings(text).visual).toEqual({ theme: 'neonDark', patterns: false, particles: false });
  });

  it('limita DAS/ARR à faixa permitida e arredonda', () => {
    const text = JSON.stringify({ version: 1, bindings: DEFAULT_BINDINGS, handling: { das: 9999, arr: -5.4 } });
    expect(parseSettings(text).handling).toEqual({ das: HANDLING_LIMITS.das.max, arr: 0 });
  });

  it('descarta teclas reservadas, duplicadas e ações desconhecidas', () => {
    const text = JSON.stringify({
      version: 1,
      bindings: { ...DEFAULT_BINDINGS, hold: ['Tab', 'KeyC'], moveLeft: ['KeyC', 'ArrowLeft'], voar: ['KeyV'] },
      handling: { das: 170, arr: 50 },
    });
    const { bindings } = parseSettings(text);
    expect(bindings.moveLeft).toEqual(['KeyC', 'ArrowLeft']); // moveLeft vem antes de hold na ordem
    expect(bindings.hold).toEqual(['ShiftLeft', 'ShiftRight']); // KeyC já usado; Tab reservado -> padrão livre
    expect(bindings).not.toHaveProperty('voar');
  });
});

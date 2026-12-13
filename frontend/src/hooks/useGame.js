import { useEffect, useRef, useState } from 'react';
import { GameEngine } from '../engine/GameEngine.js';
import { Renderer2D } from '../renderers/Renderer2D.js';
import { actionForKey } from '../input/keyboard.js';

const STEP_MS = 1000 / 60; // lógica a 60 passos/s, independente do FPS da tela (RNF01)
const MAX_FRAME_MS = 250; // evita "espiral da morte" ao voltar de uma aba inativa
const REPEATABLE_ACTIONS = new Set(['moveLeft', 'moveRight', 'softDrop']);

// Só valores que o React precisa mostrar. O tempo vai em segundos inteiros (arredondado para cima),
// assim o HUD re-renderiza 1x por segundo, e não a cada frame.
function hudFrom(snapshot) {
  return {
    status: snapshot.status,
    score: snapshot.score,
    lines: snapshot.lines,
    combo: snapshot.combo,
    maxCombo: snapshot.maxCombo,
    secondsLeft: Math.ceil(snapshot.remainingMs / 1000),
    // Fila e hold como string/primitivos: comparação barata com !== (array novo a cada frame seria sempre "diferente").
    nextQueue: snapshot.nextQueue.join(''),
    holdType: snapshot.holdType,
    canHold: snapshot.canHold,
  };
}

// Liga engine + renderer + teclado ao React.
// O React só recebe o HUD quando ele muda; o tabuleiro é desenhado direto no canvas.
export function useGame(canvasRef, { onGameOver } = {}) {
  // useState com inicializador: o engine é criado uma única vez por montagem.
  const [engine] = useState(() => new GameEngine());

  const onGameOverRef = useRef(onGameOver);
  useEffect(() => {
    onGameOverRef.current = onGameOver;
  }, [onGameOver]);

  const [hud, setHud] = useState(() => hudFrom(engine.getSnapshot()));

  useEffect(() => {
    const canvas = canvasRef.current;
    const renderer = new Renderer2D(canvas);

    // [1] Ajuste de tamanho conforme o container
    const container = canvas.parentElement;
    const fit = () => renderer.resize(container.clientWidth, container.clientHeight);
    fit();
    const resizeObserver = new ResizeObserver(fit);
    resizeObserver.observe(container);

    // [2] Eventos do engine -> efeitos visuais e callback de fim de jogo
    const unsubscribers = [
      engine.on('linesCleared', ({ rows, combo, points }) => {
        const now = performance.now();
        renderer.flashRows(rows, now);
        renderer.showText(combo > 0 ? `COMBO ×${combo}  +${points}` : `+${points}`, now);
      }),
      engine.on('hardDrop', ({ cells }) => renderer.glowCells(cells, performance.now())),
      engine.on('gameOver', (result) => onGameOverRef.current?.(result)),
    ];

    // [3] Game loop com fixed timestep
    let frameId;
    let last = performance.now();
    let accumulator = 0;
    let lastHud = hudFrom(engine.getSnapshot());

    const frame = (now) => {
      accumulator += Math.min(now - last, MAX_FRAME_MS);
      last = now;
      while (accumulator >= STEP_MS) {
        engine.update(STEP_MS);
        accumulator -= STEP_MS;
      }
      const snapshot = engine.getSnapshot();
      renderer.draw(snapshot, now);

      const nextHud = hudFrom(snapshot);
      if (Object.keys(nextHud).some((key) => nextHud[key] !== lastHud[key])) {
        lastHud = nextHud;
        setHud(nextHud);
      }
      frameId = requestAnimationFrame(frame);
    };
    frameId = requestAnimationFrame(frame);

    // [4] Teclado
    const onKeyDown = (event) => {
      const action = actionForKey(event.code);
      if (!action) return;
      event.preventDefault(); // impede espaço/setas de rolarem a página
      // Tecla segurada gera keydown repetido. Só movimento e soft drop repetem;
      // hard drop, hold, rotação e pausa valem 1x por toque. (DAS/ARR próprios vêm na sprint de input.)
      if (event.repeat && !REPEATABLE_ACTIONS.has(action)) return;
      if (action === 'start') engine.start({ seed: Date.now() });
      else engine[action]();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', onKeyDown);
      resizeObserver.disconnect();
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      renderer.dispose();
    };
  }, [canvasRef, engine]);

  return hud;
}

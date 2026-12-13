import { useEffect, useRef, useState } from 'react';
import { GameEngine } from '../engine/GameEngine.js';
import { GameStatus } from '../engine/constants.js';
import { Renderer2D } from '../renderers/Renderer2D.js';
import { actionForKey } from '../input/keyboard.js';
import { InputController } from '../input/InputController.js';
import { toggleFullscreen } from '../input/fullscreen.js';
import { ParticleSystem } from '../effects/ParticleSystem.js';
import { getTheme } from '../renderers/themes.js';

const STEP_MS = 1000 / 60; // lógica a 60 passos/s, independente do FPS da tela (RNF01)
const MAX_FRAME_MS = 250; // evita "espiral da morte" ao voltar de uma aba inativa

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

// Comandos de alto nível usados pelos botões do menu (e pelo teclado).
function createCommands(engine) {
  return {
    start: () => engine.start({ seed: Date.now() }),
    togglePause: () => engine.togglePause(),
    pause: () => engine.status === GameStatus.PLAYING && engine.togglePause(),
    resume: () => engine.status === GameStatus.PAUSED && engine.togglePause(),
    // Reiniciar = encerrar a atual (gera gameOver com QUIT) + começar outra.
    restart: () => {
      engine.quit();
      engine.start({ seed: Date.now() });
    },
    quit: () => engine.quit(),
    toggleFullscreen: () => toggleFullscreen(),
  };
}

// Liga engine + renderer + input ao React.
// O React só recebe o HUD quando ele muda; o tabuleiro é desenhado direto no canvas.
export function useGame(canvasRef, { onGameOver, settings, inputEnabled = true }) {
  // useState com inicializador: engine e comandos são criados uma única vez por montagem.
  const [engine] = useState(() => new GameEngine());
  const [commands] = useState(() => createCommands(engine));

  // [5] Refs: o loop e os listeners leem sempre o valor atual sem recriar o efeito principal.
  const onGameOverRef = useRef(onGameOver);
  const bindingsRef = useRef(settings.bindings);
  const handlingRef = useRef(settings.handling);
  const inputEnabledRef = useRef(inputEnabled);
  const controllerRef = useRef(null);
  const rendererRef = useRef(null);
  const visualRef = useRef(settings.visual);
  useEffect(() => {
    onGameOverRef.current = onGameOver;
    bindingsRef.current = settings.bindings;
    handlingRef.current = settings.handling;
    inputEnabledRef.current = inputEnabled;
    controllerRef.current?.setHandling(settings.handling);
    if (!inputEnabled) controllerRef.current?.releaseAll();
    // [7] Visual em tempo real (RF13/RF14): o renderer troca tema/padrões já no próximo frame.
    visualRef.current = settings.visual;
    rendererRef.current?.setTheme(getTheme(settings.visual.theme));
    rendererRef.current?.setPatterns(settings.visual.patterns);
  }, [onGameOver, settings, inputEnabled]);

  const [hud, setHud] = useState(() => hudFrom(engine.getSnapshot()));

  useEffect(() => {
    const canvas = canvasRef.current;
    const renderer = new Renderer2D(canvas, getTheme(visualRef.current.theme));
    renderer.setPatterns(visualRef.current.patterns);
    rendererRef.current = renderer;
    const particles = new ParticleSystem();

    // O controller fala com o engine para jogadas e com os comandos para start/pausa/tela cheia.
    const target = {
      moveLeft: () => engine.moveLeft(),
      moveRight: () => engine.moveRight(),
      softDrop: () => engine.softDrop(),
      hardDrop: () => engine.hardDrop(),
      rotateClockwise: () => engine.rotateClockwise(),
      rotateCounterClockwise: () => engine.rotateCounterClockwise(),
      hold: () => engine.hold(),
      start: commands.start,
      togglePause: commands.togglePause,
      toggleFullscreen: commands.toggleFullscreen,
    };
    const controller = new InputController(target, handlingRef.current);
    controllerRef.current = controller;

    // [1] Ajuste de tamanho conforme o container
    const container = canvas.parentElement;
    const fit = () => renderer.resize(container.clientWidth, container.clientHeight);
    fit();
    const resizeObserver = new ResizeObserver(fit);
    resizeObserver.observe(container);

    // [2] Eventos do engine -> efeitos visuais e callback de fim de jogo
    const unsubscribers = [
      engine.on('linesCleared', ({ rows, clearedCells, combo, points }) => {
        const now = performance.now();
        renderer.flashRows(rows, now);
        renderer.showText(combo > 0 ? `COMBO ×${combo}  +${points}` : `+${points}`, now);
        if (visualRef.current.particles) {
          particles.emitLineClear(clearedCells, (type) => renderer.theme.pieces[type]);
        }
      }),
      engine.on('hardDrop', ({ type, cells }) => {
        renderer.glowCells(cells, performance.now());
        if (visualRef.current.particles) particles.emitHardDrop(cells, renderer.theme.pieces[type]);
      }),
      engine.on('gameOver', (result) => {
        controller.releaseAll();
        onGameOverRef.current?.(result);
      }),
    ];

    // [3] Game loop com fixed timestep: input e engine avançam no mesmo passo.
    let frameId;
    let last = performance.now();
    let accumulator = 0;
    let lastHud = hudFrom(engine.getSnapshot());

    const frame = (now) => {
      const frameMs = Math.min(now - last, MAX_FRAME_MS);
      accumulator += frameMs;
      last = now;
      // Partículas são só visuais: avançam pelo tempo do frame (não precisam do passo fixo).
      if (visualRef.current.particles) particles.update(frameMs);
      else if (particles.count > 0) particles.clear();
      while (accumulator >= STEP_MS) {
        controller.update(STEP_MS);
        engine.update(STEP_MS);
        accumulator -= STEP_MS;
      }
      const snapshot = engine.getSnapshot();
      renderer.draw(snapshot, now, particles.particles);

      const nextHud = hudFrom(snapshot);
      if (Object.keys(nextHud).some((key) => nextHud[key] !== lastHud[key])) {
        lastHud = nextHud;
        setHud(nextHud);
      }
      frameId = requestAnimationFrame(frame);
    };
    frameId = requestAnimationFrame(frame);

    // [4] Teclado -> controller (que cuida de DAS/ARR e ignora a repetição do sistema operacional)
    const onKeyDown = (event) => {
      if (!inputEnabledRef.current) return; // tela de controles aberta: ela captura as teclas
      const action = actionForKey(bindingsRef.current, event.code);
      if (!action) return;
      event.preventDefault(); // impede espaço/setas de rolarem a página
      controller.press(action);
      if (action === 'togglePause') controller.releaseAll();
    };
    const onKeyUp = (event) => {
      const action = actionForKey(bindingsRef.current, event.code);
      if (action) controller.release(action);
    };

    // [6] Janela perdeu o foco (alt-tab, outra aba): pausa e solta as teclas, senão o timer corre sozinho
    // e uma tecla "presa" continuaria deslizando a peça.
    const onBlur = () => {
      controller.releaseAll();
      commands.pause();
    };
    const onVisibility = () => document.hidden && onBlur();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      resizeObserver.disconnect();
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      renderer.dispose();
      controllerRef.current = null;
      rendererRef.current = null;
    };
  }, [canvasRef, engine, commands]);

  return { hud, commands };
}

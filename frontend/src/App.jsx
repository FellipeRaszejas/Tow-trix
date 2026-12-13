import { useCallback, useRef } from 'react';
import { useGame } from './hooks/useGame.js';
import { useBestScore } from './hooks/useBestScore.js';
import { Hud } from './components/Hud.jsx';
import { NextPreview } from './components/NextPreview.jsx';
import { Overlay } from './components/Overlay.jsx';

export default function App() {
  const canvasRef = useRef(null);
  const best = useBestScore();
  const { save } = best;

  // Fim de jogo => envia o score para o backend; a resposta já traz o recorde atualizado.
  const handleGameOver = useCallback(({ score, lines }) => save({ score, lines }), [save]);
  const hud = useGame(canvasRef, { onGameOver: handleGameOver });

  return (
    <main className="app">
      <aside className="panel">
        <Hud score={hud.score} lines={hud.lines} best={best} />
      </aside>

      <section className="board-area">
        <div className="board-frame">
          <canvas ref={canvasRef} className="board-canvas" aria-label="Tabuleiro" />
          <Overlay status={hud.status} score={hud.score} best={best} />
        </div>
      </section>

      <aside className="panel">
        <h3 className="panel-title">Próxima</h3>
        <NextPreview type={hud.nextType} />
      </aside>
    </main>
  );
}

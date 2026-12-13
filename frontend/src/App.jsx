import { useCallback, useRef, useState } from 'react';
import { useGame } from './hooks/useGame.js';
import { useBestScore } from './hooks/useBestScore.js';
import { Hud } from './components/Hud.jsx';
import { NextPreview } from './components/NextPreview.jsx';
import { Overlay } from './components/Overlay.jsx';

export default function App() {
  const canvasRef = useRef(null);
  const best = useBestScore();
  const [endReason, setEndReason] = useState(null);
  const { save } = best;

  // Fim de jogo => envia o score para o backend; a resposta já traz o recorde atualizado.
  const handleGameOver = useCallback(
    ({ score, lines, maxCombo, reason }) => {
      setEndReason(reason);
      save({ score, lines, maxCombo, endReason: reason });
    },
    [save],
  );
  const hud = useGame(canvasRef, { onGameOver: handleGameOver });

  return (
    <main className="app">
      <aside className="panel">
        <Hud hud={hud} best={best} />
      </aside>

      <section className="board-area">
        <div className="board-frame">
          <canvas ref={canvasRef} className="board-canvas" aria-label="Tabuleiro" />
          <Overlay hud={hud} endReason={endReason} best={best} />
        </div>
      </section>

      <aside className="panel">
        <h3 className="panel-title">Próxima</h3>
        <NextPreview type={hud.nextType} />
      </aside>
    </main>
  );
}

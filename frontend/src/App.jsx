import { useCallback, useRef, useState } from 'react';
import { useGame } from './hooks/useGame.js';
import { useBestScore } from './hooks/useBestScore.js';
import { Hud } from './components/Hud.jsx';
import { PiecePreview } from './components/PiecePreview.jsx';
import { Overlay } from './components/Overlay.jsx';

export default function App() {
  const canvasRef = useRef(null);
  const best = useBestScore();
  const { save } = best;
  // Resultado completo da última partida (motivo e estatísticas), vindo do evento gameOver do engine.
  const [lastMatch, setLastMatch] = useState(null);

  // Fim de jogo => envia a partida para o backend; a resposta já traz o recorde atualizado.
  const handleGameOver = useCallback(
    ({ reason, ...stats }) => {
      const match = { ...stats, endReason: reason };
      setLastMatch(match);
      save(match);
    },
    [save],
  );
  const hud = useGame(canvasRef, { onGameOver: handleGameOver });
  const nextQueue = hud.nextQueue.split('');

  return (
    <main className="app">
      <aside className="side">
        <section className="panel">
          <h3 className="panel-title">
            Hold <kbd>C</kbd>
          </h3>
          <PiecePreview type={hud.holdType} dimmed={!hud.canHold} label="Peça guardada" />
        </section>
        <section className="panel">
          <Hud hud={hud} best={best} />
        </section>
      </aside>

      <section className="board-area">
        <div className="board-frame">
          <canvas ref={canvasRef} className="board-canvas" aria-label="Tabuleiro" />
          <Overlay hud={hud} lastMatch={lastMatch} best={best} />
        </div>
      </section>

      <aside className="side">
        <section className="panel">
          <h3 className="panel-title">Próximas</h3>
          <div className="next-queue">
            {nextQueue.map((type, index) => (
              // índice como key: a posição na fila é a identidade do slot
              <PiecePreview key={index} type={type} cell={index === 0 ? 20 : 14} label={`Próxima ${index + 1}`} />
            ))}
          </div>
        </section>
      </aside>
    </main>
  );
}

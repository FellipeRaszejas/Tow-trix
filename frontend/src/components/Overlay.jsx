import { EndReason, GameStatus } from '../engine/constants.js';

const END_REASON_TEXT = {
  [EndReason.TIME_UP]: 'Tempo esgotado!',
  [EndReason.BLOCK_OUT]: 'Tabuleiro cheio: a peça não coube.',
  [EndReason.LOCK_OUT]: 'Peça travou acima do tabuleiro.',
};

function SaveStatus({ best }) {
  if (best.status === 'saving') return <p className="muted">Salvando score…</p>;
  if (best.status === 'error') return <p className="error">Não foi possível salvar: {best.error}</p>;
  if (best.lastResult?.newBest) return <p className="highlight">Novo recorde!</p>;
  if (best.lastResult) return <p className="muted">Score salvo.</p>;
  return null;
}

// PPS (pieces per second): peças fixadas por segundo de partida. Métrica de velocidade do Tetris competitivo.
function piecesPerSecond({ piecesPlaced, durationMs }) {
  if (!durationMs) return '0.00';
  return (piecesPlaced / (durationMs / 1000)).toFixed(2);
}

export function Overlay({ hud, lastMatch, best }) {
  if (hud.status === GameStatus.PLAYING) return null;

  return (
    <div className="overlay" role="dialog" aria-live="polite">
      {hud.status === GameStatus.READY && (
        <>
          <h2>TOW-TRIX</h2>
          <p>Faça o máximo de pontos em 2 minutos.</p>
          <p>Pressione <kbd>Enter</kbd> para jogar</p>
        </>
      )}
      {hud.status === GameStatus.PAUSED && (
        <>
          <h2>Pausado</h2>
          <p><kbd>P</kbd> ou <kbd>Esc</kbd> para continuar</p>
        </>
      )}
      {hud.status === GameStatus.GAME_OVER && (
        <>
          <h2>Game Over</h2>
          {lastMatch && <p className="muted">{END_REASON_TEXT[lastMatch.endReason]}</p>}
          <p className="final-score">{hud.score.toLocaleString('pt-BR')} pts</p>
          <p className="muted">
            {hud.lines} linhas · combo máximo ×{hud.maxCombo}
          </p>
          {lastMatch && (
            <p className="muted">
              {lastMatch.piecesPlaced} peças · {piecesPerSecond(lastMatch)} PPS · {lastMatch.holdsUsed} holds
            </p>
          )}
          <SaveStatus best={best} />
          <p><kbd>Enter</kbd> para jogar de novo</p>
        </>
      )}
      <ul className="controls">
        <li><kbd>←</kbd><kbd>→</kbd> / <kbd>A</kbd><kbd>D</kbd> mover</li>
        <li><kbd>↓</kbd> / <kbd>S</kbd> soft drop</li>
        <li><kbd>↑</kbd> / <kbd>W</kbd> girar ↻ · <kbd>Z</kbd> girar ↺</li>
        <li><kbd>Espaço</kbd> hard drop</li>
        <li><kbd>C</kbd> / <kbd>Shift</kbd> hold</li>
        <li><kbd>P</kbd> / <kbd>Esc</kbd> pausa</li>
      </ul>
    </div>
  );
}

import { EndReason, GameStatus } from '../engine/constants.js';
import { ACTIONS, FIXED_BINDINGS, keyLabel } from '../input/keyboard.js';

const END_REASON_TEXT = {
  [EndReason.TIME_UP]: 'Tempo esgotado!',
  [EndReason.BLOCK_OUT]: 'Tabuleiro cheio: a peça não coube.',
  [EndReason.LOCK_OUT]: 'Peça travou acima do tabuleiro.',
  [EndReason.QUIT]: 'Partida encerrada pelo menu.',
};

// Atalhos que aparecem nas telas (o resto fica na tela de controles).
const SHORTCUTS_SHOWN = ['moveLeft', 'moveRight', 'softDrop', 'hardDrop', 'rotateClockwise', 'rotateCounterClockwise', 'hold', 'togglePause', 'toggleFullscreen'];

// PPS (pieces per second): peças fixadas por segundo de partida. Métrica de velocidade do Tetris competitivo.
function piecesPerSecond({ piecesPlaced, durationMs }) {
  if (!durationMs) return '0.00';
  return (piecesPlaced / (durationMs / 1000)).toFixed(2);
}

function SaveStatus({ best, lastMatch }) {
  if (lastMatch && !lastMatch.submitted) return <p className="muted">Partida sem peças fixadas: não foi salva.</p>;
  if (best.status === 'saving') return <p className="muted">Salvando score…</p>;
  if (best.status === 'error') return <p className="error">Não foi possível salvar: {best.error}</p>;
  if (best.lastResult?.newBest) return <p className="highlight">Novo recorde!</p>;
  if (best.lastResult) return <p className="muted">Score salvo.</p>;
  return null;
}

// Lista de atalhos gerada a partir das teclas ATUAIS do jogador (RF19: "expor os atalhos vigentes").
function Shortcuts({ bindings }) {
  return (
    <ul className="controls">
      {ACTIONS.filter(({ id }) => SHORTCUTS_SHOWN.includes(id)).map(({ id, label }) => {
        const fixed = Object.keys(FIXED_BINDINGS).filter((code) => FIXED_BINDINGS[code] === id);
        return (
          <li key={id}>
            {[...bindings[id], ...fixed].map((code) => (
              <kbd key={code}>{keyLabel(code)}</kbd>
            ))}{' '}
            {label}
          </li>
        );
      })}
    </ul>
  );
}

function MenuButton({ onClick, primary = false, children }) {
  return (
    <button type="button" className={primary ? 'btn primary' : 'btn'} onClick={onClick}>
      {children}
    </button>
  );
}

export function Overlay({ hud, lastMatch, best, bindings, commands, onOpenSettings }) {
  if (hud.status === GameStatus.PLAYING) return null;
  const startKey = keyLabel(bindings.start[0]);

  return (
    <div className="overlay" role="dialog" aria-live="polite">
      {hud.status === GameStatus.READY && (
        <>
          <h2>TOW-TRIX</h2>
          <p>Faça o máximo de pontos em 2 minutos.</p>
          <div className="menu-buttons">
            <MenuButton primary onClick={commands.start}>Jogar ({startKey})</MenuButton>
            <MenuButton onClick={onOpenSettings}>Configurações</MenuButton>
          </div>
        </>
      )}

      {hud.status === GameStatus.PAUSED && (
        <>
          <h2>Pausado</h2>
          <p className="muted">
            Tempo restante: {Math.floor(hud.secondsLeft / 60)}:{String(hud.secondsLeft % 60).padStart(2, '0')}
          </p>
          <div className="menu-buttons vertical">
            <MenuButton primary onClick={commands.resume}>Continuar</MenuButton>
            <MenuButton onClick={commands.restart}>Reiniciar partida</MenuButton>
            <MenuButton onClick={onOpenSettings}>Configurações</MenuButton>
            <MenuButton onClick={commands.quit}>Encerrar partida</MenuButton>
          </div>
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
          <SaveStatus best={best} lastMatch={lastMatch} />
          <div className="menu-buttons">
            <MenuButton primary onClick={commands.start}>Jogar de novo ({startKey})</MenuButton>
            <MenuButton onClick={onOpenSettings}>Configurações</MenuButton>
          </div>
        </>
      )}

      <Shortcuts bindings={bindings} />
    </div>
  );
}

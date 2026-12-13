const LOW_TIME_SECONDS = 10;

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function BestScore({ best }) {
  if (best.status === 'loading') return <span className="muted">carregando…</span>;
  if (best.status === 'error' && best.bestScore === null) {
    return (
      <span className="error" title={best.error}>
        servidor offline <button type="button" onClick={best.reload}>tentar de novo</button>
      </span>
    );
  }
  return <span>{(best.bestScore ?? 0).toLocaleString('pt-BR')}</span>;
}

export function Hud({ hud, best }) {
  const lowTime = hud.secondsLeft <= LOW_TIME_SECONDS;

  return (
    <dl className="hud">
      <div>
        <dt>Tempo</dt>
        <dd data-testid="time" className={lowTime ? 'time-low' : undefined}>
          {formatTime(hud.secondsLeft)}
        </dd>
      </div>
      <div>
        <dt>Score</dt>
        <dd data-testid="score">{hud.score.toLocaleString('pt-BR')}</dd>
      </div>
      <div>
        <dt>Linhas</dt>
        <dd data-testid="lines">{hud.lines}</dd>
      </div>
      <div>
        <dt>Combo</dt>
        <dd data-testid="combo" className={hud.combo > 0 ? 'combo-active' : undefined}>
          {hud.combo > 0 ? `×${hud.combo}` : '—'}
        </dd>
      </div>
      <div>
        <dt>Recorde</dt>
        <dd data-testid="best">
          <BestScore best={best} />
        </dd>
      </div>
    </dl>
  );
}

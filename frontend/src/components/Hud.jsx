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

export function Hud({ score, lines, best }) {
  return (
    <dl className="hud">
      <div>
        <dt>Score</dt>
        <dd data-testid="score">{score.toLocaleString('pt-BR')}</dd>
      </div>
      <div>
        <dt>Linhas</dt>
        <dd data-testid="lines">{lines}</dd>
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

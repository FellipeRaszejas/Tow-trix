import { EndReason } from '../engine/constants.js';

const REASON_LABELS = {
  [EndReason.TIME_UP]: 'Tempo',
  [EndReason.BLOCK_OUT]: 'Block out',
  [EndReason.LOCK_OUT]: 'Lock out',
  [EndReason.QUIT]: 'Encerradas',
};

const format = (value) => value.toLocaleString('pt-BR');

// Painel "Histórico": estatísticas de todas as partidas salvas no servidor (GET /api/scores/summary).
export function StatsPanel({ stats }) {
  if (stats.status === 'loading' && !stats.summary) return <p className="muted">carregando…</p>;
  if (!stats.summary) {
    return (
      <p className="error" title={stats.error}>
        servidor offline <button type="button" onClick={stats.reload}>tentar de novo</button>
      </p>
    );
  }

  const { totalMatches, averageScore, totalLines, bestPiecesPerSecond, endReasons } = stats.summary;
  return (
    <>
      <dl className="stats">
        <div>
          <dt>Partidas</dt>
          <dd data-testid="stat-matches">{format(totalMatches)}</dd>
        </div>
        <div>
          <dt>Média</dt>
          <dd>{format(averageScore)}</dd>
        </div>
        <div>
          <dt>Linhas</dt>
          <dd>{format(totalLines)}</dd>
        </div>
        <div>
          <dt>Melhor PPS</dt>
          <dd>{bestPiecesPerSecond.toFixed(2)}</dd>
        </div>
      </dl>
      <ul className="reasons" aria-label="Como as partidas terminaram">
        {Object.entries(REASON_LABELS).map(([reason, label]) => (
          <li key={reason}>
            <span>{label}</span>
            <span>{format(endReasons[reason] ?? 0)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

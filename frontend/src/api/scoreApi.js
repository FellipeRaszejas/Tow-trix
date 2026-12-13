// Cliente HTTP da API de scores (backend Spring Boot).
// Em dev, o Vite faz proxy de /api para http://localhost:8080 (ver vite.config.js).
// Em produção, VITE_API_URL aponta para o backend no Render.
const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const TIMEOUT_MS = 8000;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...options.headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (cause) {
    throw new ApiError(`Servidor indisponível (${cause.name})`, 0);
  }
  if (!response.ok) {
    // O backend responde erros no formato ProblemDetail (RFC 9457): { title, detail, status }
    const problem = await response.json().catch(() => null);
    throw new ApiError(problem?.detail ?? `Erro HTTP ${response.status}`, response.status);
  }
  return response.json();
}

/** @returns {Promise<{ bestScore: number }>} */
export function getBestScore() {
  return request('/api/scores/best');
}

/**
 * Estatísticas de todas as partidas (Sprint 5).
 * @returns {Promise<{ totalMatches: number, bestScore: number, averageScore: number, totalLines: number,
 *   bestPiecesPerSecond: number, endReasons: Record<'TIME_UP'|'BLOCK_OUT'|'LOCK_OUT'|'QUIT', number> }>}
 */
export function getSummary() {
  return request('/api/scores/summary');
}

/**
 * endReason usa os mesmos nomes do backend: 'TIME_UP' | 'BLOCK_OUT' | 'LOCK_OUT'.
 * @returns {Promise<{ id: number, score: number, lines: number, maxCombo: number, endReason: string,
 *   piecesPlaced: number, holdsUsed: number, durationMs: number,
 *   createdAt: string, bestScore: number, newBest: boolean }>}
 */
export function submitScore(match) {
  const { score, lines, maxCombo, endReason, piecesPlaced, holdsUsed, durationMs } = match;
  return request('/api/scores', {
    method: 'POST',
    // Monta o corpo campo a campo: só vai para a API o que o contrato define.
    body: JSON.stringify({ score, lines, maxCombo, endReason, piecesPlaced, holdsUsed, durationMs }),
  });
}

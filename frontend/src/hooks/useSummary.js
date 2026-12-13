import { useCallback, useEffect, useState } from 'react';
import { getSummary } from '../api/scoreApi.js';

// Estatísticas de todas as partidas, vindas do servidor.
// refreshKey: quando muda (ex.: uma partida acabou de ser salva), busca de novo.
export function useSummary(refreshKey) {
  const [state, setState] = useState({ summary: null, status: 'loading', error: null });

  const load = useCallback(async () => {
    try {
      const summary = await getSummary();
      setState({ summary, status: 'ready', error: null });
    } catch (error) {
      setState((s) => ({ ...s, status: 'error', error: error.message }));
    }
  }, []);

  useEffect(() => {
    let active = true;
    getSummary()
      .then((summary) => active && setState({ summary, status: 'ready', error: null }))
      .catch((error) => active && setState((s) => ({ ...s, status: 'error', error: error.message })));
    return () => {
      active = false;
    };
  }, [refreshKey]);

  return { ...state, reload: load };
}

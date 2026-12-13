import { useCallback, useEffect, useState } from 'react';
import { getBestScore, submitScore } from '../api/scoreApi.js';

// Estado do recorde vindo do servidor.
// status: 'loading' | 'ready' | 'saving' | 'error'
export function useBestScore() {
  const [state, setState] = useState({ bestScore: null, status: 'loading', error: null, lastResult: null });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, status: 'loading', error: null }));
    try {
      const { bestScore } = await getBestScore();
      setState((s) => ({ ...s, bestScore, status: 'ready' }));
    } catch (error) {
      setState((s) => ({ ...s, status: 'error', error: error.message }));
    }
  }, []);

  const save = useCallback(async ({ score, lines, maxCombo, endReason }) => {
    setState((s) => ({ ...s, status: 'saving', error: null, lastResult: null }));
    try {
      const result = await submitScore({ score, lines, maxCombo, endReason });
      setState({ bestScore: result.bestScore, status: 'ready', error: null, lastResult: result });
    } catch (error) {
      setState((s) => ({ ...s, status: 'error', error: error.message }));
    }
  }, []);

  useEffect(() => {
    // Busca inicial do recorde. setState só acontece depois do await (assíncrono).
    let active = true;
    getBestScore()
      .then(({ bestScore }) => active && setState((s) => ({ ...s, bestScore, status: 'ready' })))
      .catch((error) => active && setState((s) => ({ ...s, status: 'error', error: error.message })));
    return () => {
      active = false;
    };
  }, []);

  return { ...state, reload: load, save };
}

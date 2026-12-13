import { useCallback, useState } from 'react';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../input/settings.js';

// Configurações do jogador: carrega do localStorage uma vez e salva a cada mudança.
export function useSettings() {
  const [settings, setSettings] = useState(loadSettings);
  const [persisted, setPersisted] = useState(true); // false = navegador bloqueou o localStorage

  const update = useCallback((next) => {
    setSettings(next);
    setPersisted(saveSettings(next));
  }, []);

  const reset = useCallback(() => update(structuredClone(DEFAULT_SETTINGS)), [update]);

  return { settings, update, reset, persisted };
}

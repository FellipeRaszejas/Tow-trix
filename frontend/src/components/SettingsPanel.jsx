import { useEffect, useState } from 'react';
import { ACTIONS, FIXED_BINDINGS, RESERVED_CODES, assignKey, keyLabel, removeKey } from '../input/keyboard.js';
import { HANDLING_LIMITS } from '../input/settings.js';

// Tela de controles (RF17): remapeamento de teclas + ajuste de DAS/ARR.
export function SettingsPanel({ settings, persisted, onChange, onReset, onClose }) {
  const [capturing, setCapturing] = useState(null); // id da ação esperando uma tecla
  const [message, setMessage] = useState('');

  // Captura de tecla. Listener na fase de captura (true) para agir antes de qualquer outro.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (!capturing) {
        if (event.code === 'Escape') {
          // stopPropagation: sem isso o mesmo Esc chega ao listener do jogo (já reativado) e despausa.
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (event.code === 'Escape') {
        setCapturing(null);
        setMessage('');
        return;
      }
      if (RESERVED_CODES.includes(event.code)) {
        setMessage(`${keyLabel(event.code)} é reservada e não pode ser usada.`);
        return;
      }
      onChange({ ...settings, bindings: assignKey(settings.bindings, capturing, event.code) });
      setCapturing(null);
      setMessage('');
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [capturing, settings, onChange, onClose]);

  const setHandling = (key, value) =>
    onChange({ ...settings, handling: { ...settings.handling, [key]: Number(value) } });

  const fixedFor = (actionId) =>
    Object.entries(FIXED_BINDINGS)
      .filter(([, id]) => id === actionId)
      .map(([code]) => code);

  return (
    <div className="settings" role="dialog" aria-label="Controles">
      <h2>Controles</h2>

      <table className="bindings">
        <tbody>
          {ACTIONS.map(({ id, label }) => {
            const keys = settings.bindings[id];
            return (
              <tr key={id}>
                <th scope="row">{label}</th>
                <td>
                  {keys.map((code) => (
                    <span className="key-chip" key={code}>
                      <kbd>{keyLabel(code)}</kbd>
                      {keys.length > 1 && (
                        <button
                          type="button"
                          className="chip-remove"
                          aria-label={`Remover ${keyLabel(code)} de ${label}`}
                          onClick={() => onChange({ ...settings, bindings: removeKey(settings.bindings, id, code) })}
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                  {fixedFor(id).map((code) => (
                    <span className="key-chip fixed" key={code} title="Tecla fixa">
                      <kbd>{keyLabel(code)}</kbd>
                    </span>
                  ))}
                  <button
                    type="button"
                    className={capturing === id ? 'capture active' : 'capture'}
                    onClick={() => setCapturing(capturing === id ? null : id)}
                  >
                    {capturing === id ? 'aperte uma tecla… (Esc cancela)' : '+ tecla'}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="handling">
        <label>
          <span className="handling-title">
            DAS <span className="muted">(atraso até deslizar)</span>
          </span>
          <input
            type="range"
            {...HANDLING_LIMITS.das}
            value={settings.handling.das}
            onChange={(e) => setHandling('das', e.target.value)}
          />
          <output>{settings.handling.das} ms</output>
        </label>
        <label>
          <span className="handling-title">
            ARR <span className="muted">(intervalo do deslize; 0 = instantâneo)</span>
          </span>
          <input
            type="range"
            {...HANDLING_LIMITS.arr}
            value={settings.handling.arr}
            onChange={(e) => setHandling('arr', e.target.value)}
          />
          <output>{settings.handling.arr} ms</output>
        </label>
      </div>

      {message && <p className="error">{message}</p>}
      {!persisted && <p className="error">O navegador bloqueou o armazenamento: as mudanças valem só nesta aba.</p>}

      <div className="menu-buttons">
        <button type="button" className="btn" onClick={onReset}>
          Restaurar padrão
        </button>
        <button type="button" className="btn primary" onClick={onClose}>
          Voltar
        </button>
      </div>
    </div>
  );
}

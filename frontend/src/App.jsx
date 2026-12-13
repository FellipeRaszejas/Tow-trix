import { useCallback, useEffect, useRef, useState } from 'react';
import { useGame } from './hooks/useGame.js';
import { useBestScore } from './hooks/useBestScore.js';
import { useSettings } from './hooks/useSettings.js';
import { useSummary } from './hooks/useSummary.js';
import { EndReason } from './engine/constants.js';
import { Hud } from './components/Hud.jsx';
import { PiecePreview } from './components/PiecePreview.jsx';
import { Overlay } from './components/Overlay.jsx';
import { SettingsPanel } from './components/SettingsPanel.jsx';
import { StatsPanel } from './components/StatsPanel.jsx';
import { getTheme } from './renderers/themes.js';
import { keyLabel } from './input/keyboard.js';

// Partida encerrada pelo menu sem nenhuma peça fixada não tem o que registrar.
function shouldSubmit(match) {
  return !(match.endReason === EndReason.QUIT && match.piecesPlaced === 0);
}

export default function App() {
  const canvasRef = useRef(null);
  const best = useBestScore();
  const { save } = best;
  const { settings, update: updateSettings, reset: resetSettings, persisted } = useSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Resultado completo da última partida (motivo e estatísticas), vindo do evento gameOver do engine.
  const [lastMatch, setLastMatch] = useState(null);
  // Histórico do servidor: rebusca toda vez que uma partida nova é salva (id muda).
  const stats = useSummary(best.lastResult?.id);
  const theme = getTheme(settings.visual.theme);
  const { patterns } = settings.visual;

  // [7] Tema da interface: o CSS troca as variáveis por [data-theme] (index.css).
  useEffect(() => {
    document.documentElement.dataset.theme = theme.id;
  }, [theme.id]);

  // Fim de jogo => envia a partida para o backend; a resposta já traz o recorde atualizado.
  const handleGameOver = useCallback(
    ({ reason, ...stats }) => {
      const match = { ...stats, endReason: reason };
      const submitted = shouldSubmit(match);
      setLastMatch({ ...match, submitted });
      if (submitted) save(match);
    },
    [save],
  );

  const { hud, commands } = useGame(canvasRef, {
    onGameOver: handleGameOver,
    settings,
    inputEnabled: !settingsOpen, // com a tela de controles aberta, as teclas vão para ela
  });
  const nextQueue = hud.nextQueue.split('');

  const openSettings = useCallback(() => {
    commands.pause();
    setSettingsOpen(true);
  }, [commands]);

  return (
    <main className="app">
      <aside className="side">
        <section className="panel">
          <h3 className="panel-title">
            Hold <kbd>{keyLabel(settings.bindings.hold[0])}</kbd>
          </h3>
          <PiecePreview
            type={hud.holdType}
            dimmed={!hud.canHold}
            label="Peça guardada"
            theme={theme}
            patterns={patterns}
          />
        </section>
        <section className="panel">
          <Hud hud={hud} best={best} />
        </section>
        <section className="panel">
          <h3 className="panel-title">Histórico</h3>
          <StatsPanel stats={stats} />
        </section>
      </aside>

      <section className="board-area">
        <div className="board-frame">
          <canvas ref={canvasRef} className="board-canvas" aria-label="Tabuleiro" />
          {settingsOpen ? (
            <div className="overlay">
              <SettingsPanel
                settings={settings}
                persisted={persisted}
                onChange={updateSettings}
                onReset={resetSettings}
                onClose={() => setSettingsOpen(false)}
              />
            </div>
          ) : (
            <Overlay
              hud={hud}
              lastMatch={lastMatch}
              best={best}
              bindings={settings.bindings}
              commands={commands}
              onOpenSettings={openSettings}
            />
          )}
        </div>
      </section>

      <aside className="side">
        <section className="panel">
          <h3 className="panel-title">Próximas</h3>
          <div className="next-queue">
            {nextQueue.map((type, index) => (
              // índice como key: a posição na fila é a identidade do slot
              <PiecePreview
                key={index}
                type={type}
                cell={index === 0 ? 20 : 14}
                label={`Próxima ${index + 1}`}
                theme={theme}
                patterns={patterns}
              />
            ))}
          </div>
        </section>
        <section className="panel fullscreen-hint">
          <button type="button" className="btn" onClick={commands.toggleFullscreen}>
            Tela cheia ({keyLabel(settings.bindings.toggleFullscreen[0])})
          </button>
        </section>
      </aside>
    </main>
  );
}

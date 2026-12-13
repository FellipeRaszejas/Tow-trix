# Frontend

React 19 + Vite, em JavaScript. O React cuida só da interface ao redor do tabuleiro (HUD, menus e painéis); o jogo em si é JS puro.

## Estrutura

```
frontend/src/
├── engine/           # regras do jogo — sem DOM/React
│   ├── constants.js      # tamanhos, tempos, pontos, estados, motivos de fim
│   ├── tetrominoes.js    # formas, rotação de matriz, células absolutas
│   ├── srs.js            # tabelas de wall kick (y já invertido para "y para baixo")
│   ├── random.js         # RNG com seed (mulberry32) + 7-bag
│   ├── board.js          # criar, colisão, fixar, limpar linhas (funções puras)
│   ├── scoring.js        # curva de gravity, pontos de limpeza (funções puras)
│   └── GameEngine.js     # máquina de estados, comandos, eventos, snapshot
├── input/
│   ├── keyboard.js       # ações, teclas padrão, remapeamento, nomes das teclas
│   ├── InputController.js# press/release/update com DAS/ARR (sem DOM)
│   ├── settings.js       # parse/serialize/validação das configurações (localStorage)
│   └── fullscreen.js     # Fullscreen API
├── renderers/
│   ├── themes.js         # Neon Dark, Cyber, Minimal
│   ├── drawMino.js       # 3 estilos de bloco + padrões
│   ├── patterns.js       # padrões de daltonismo por peça
│   └── Renderer2D.js     # desenha tabuleiro, ghost, efeitos, partículas
├── effects/
│   └── ParticleSystem.js # simulação de partículas (sem Canvas)
├── api/scoreApi.js       # fetch com timeout e erros ProblemDetail
├── hooks/
│   ├── useGame.js        # cria engine/renderer/input e roda o game loop
│   ├── useBestScore.js   # recorde do servidor + envio da partida
│   ├── useSummary.js     # estatísticas do servidor
│   └── useSettings.js    # carrega/salva configurações
└── components/           # Hud, Overlay (menus), SettingsPanel, StatsPanel, PiecePreview
```

Cada pasta com lógica tem `__tests__/` ao lado.

## GameEngine — API pública

| Método / evento | O que faz |
|---|---|
| `new GameEngine({ seed })` | Cria em `READY` |
| `start({ seed })` | Começa a partida (ou reinicia depois de `GAME_OVER`) |
| `update(ms)` | Avança timer, gravity e lock delay |
| `moveLeft/moveRight/softDrop/hardDrop` | Comandos de movimento |
| `rotateClockwise/rotateCounterClockwise` | Rotação SRS com wall kick |
| `hold()` | Hold (1 por peça) |
| `togglePause()`, `quit()` | Pausa e encerramento |
| `getSnapshot()` | Cópia do estado para os renderers |
| `on('linesCleared' \| 'hardDrop' \| 'hold' \| 'gameOver', fn)` | Inscreve um ouvinte; retorna a função de cancelamento |

O snapshot traz: `status`, `score`, `lines`, `combo`, `maxCombo`, `remainingMs`, `gravityMs`, `nextQueue`, `holdType`, `canHold`, `piecesPlaced`, `holdsUsed`, `board` (15 linhas visíveis), `active` e `ghost` (tipo + células).

## Input

`InputController` recebe **ações**, não teclas. O mapeamento tecla → ação está em `keyboard.js` e pode ser personalizado. Ele:
- ignora a repetição automática do sistema operacional (`keydown` repetido);
- aplica DAS/ARR nos movimentos laterais (a última direção apertada vence);
- repete o soft drop a cada 50 ms enquanto a tecla está segurada;
- é atualizado no mesmo passo fixo do engine, por isso é testado com o **engine real**.

## Renderização

- `Renderer2D` respeita o `devicePixelRatio` (canvas nítido em telas de alta densidade) e calcula o tamanho da célula a partir do container (`ResizeObserver`).
- Ordem de desenho: fundo → grade → blocos fixados → ghost → peça ativa → efeitos (flash, glow, texto) → partículas.
- Tema e padrões trocam em tempo real (`setTheme`, `setPatterns`).

## Partículas

Simulação pura em unidades de célula. O brilho segue `e^(−t/220 ms)`, a velocidade tem arrasto `e^(−t/300 ms)` e há uma leve gravidade. Partículas com vida acima de 1 s ou brilho abaixo de 2% são removidas, e o total é limitado a 500.

## Comunicação com o backend

- `scoreApi.js` usa `fetch` com timeout de 8 s (`AbortSignal.timeout`) e lê o `detail` do ProblemDetail em caso de erro.
- Em dev, o Vite faz proxy de `/api` para `http://localhost:8080`. Em produção, `VITE_API_URL` aponta para o backend.
- Com o servidor fora do ar, o jogo funciona normalmente e o HUD mostra "servidor offline" com um botão para tentar de novo.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento (porta 5173) |
| `npm test` | Vitest (todos os testes) |
| `npm run lint` | oxlint |
| `npm run build` | Build de produção em `dist/` |

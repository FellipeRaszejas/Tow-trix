# Arquitetura

## Visão geral

```mermaid
flowchart LR
  subgraph Navegador["Navegador (Vercel/CDN)"]
    direction TB
    Input["InputController<br/>(teclado, DAS/ARR)"] -->|comandos| Engine["GameEngine<br/>(regras, JS puro)"]
    Engine -->|snapshot read-only| Renderer["Renderer2D<br/>(Canvas)"]
    Engine -->|eventos| Particles["ParticleSystem"]
    Particles --> Renderer
    Engine -->|gameOver| ApiClient["scoreApi.js"]
    UI["React<br/>(HUD, menus, painéis)"] -.lê HUD.-> Engine
  end
  ApiClient -->|HTTPS / JSON| API["Spring Boot<br/>/api/scores"]
  API --> DB[(PostgreSQL)]
```

## Princípios

1. **O engine não conhece a tela.** O `GameEngine` é JavaScript puro: não usa DOM, Canvas nem React. Ele guarda o estado da partida e expõe `getSnapshot()`, uma cópia que os renderers só leem. Por isso dá para testar todas as regras sem navegador e trocar de renderer (2D↔3D, Sprint 7) sem perder a partida.
2. **Determinismo.** As peças vêm de um RNG com *seed* (`mulberry32`) + 7-bag. A mesma seed gera sempre a mesma partida. Isso permite testar sem mocks e, no futuro, fazer replay e validar partidas no servidor.
3. **Fixed timestep.** A lógica avança em passos fixos de 1/60 s, independente do FPS da tela (RNF01). O `requestAnimationFrame` só acumula tempo e desenha.
4. **Comunicação por eventos.** O engine emite `linesCleared`, `hardDrop`, `hold` e `gameOver`. Efeitos visuais, partículas e o envio do score se inscrevem nesses eventos, sem o engine saber quem está ouvindo.
5. **Backend como fonte de verdade do histórico.** O cliente calcula a partida e o servidor valida a coerência dos números (regras cruzadas) e persiste.

## Máquina de estados do engine

```mermaid
stateDiagram-v2
  [*] --> READY
  READY --> PLAYING: start()
  PLAYING --> PAUSED: togglePause() / janela perde foco
  PAUSED --> PLAYING: togglePause()
  PLAYING --> GAME_OVER: TIME_UP / BLOCK_OUT / LOCK_OUT
  PLAYING --> GAME_OVER: quit() (QUIT)
  PAUSED --> GAME_OVER: quit() (QUIT)
  GAME_OVER --> PLAYING: start() (nova seed)
```

## Fluxo de um frame

```mermaid
sequenceDiagram
  participant RAF as requestAnimationFrame
  participant IC as InputController
  participant GE as GameEngine
  participant PS as ParticleSystem
  participant R as Renderer2D
  participant React
  RAF->>RAF: acumula o tempo do frame (máx. 250 ms)
  loop enquanto acumulado >= 16,7 ms
    RAF->>IC: update(16,7) (DAS/ARR, soft drop)
    RAF->>GE: update(16,7) (timer, gravity, lock delay)
  end
  RAF->>PS: update(tempo do frame)
  RAF->>GE: getSnapshot()
  RAF->>R: draw(snapshot, partículas)
  RAF->>React: setHud() só se score/tempo/fila mudaram
```

O React **não** re-renderiza a cada frame: o tabuleiro é desenhado direto no canvas e o HUD só atualiza quando um valor visível muda (o tempo, por exemplo, em segundos inteiros).

## Fim de partida (integração front ↔ back)

```mermaid
sequenceDiagram
  participant GE as GameEngine
  participant App as App.jsx
  participant API as Spring Boot
  participant DB as PostgreSQL
  GE->>App: gameOver {score, lines, maxCombo, piecesPlaced, holdsUsed, durationMs, reason}
  alt QUIT sem nenhuma peça fixada
    App->>App: não envia ("não foi salva")
  else demais casos
    App->>API: POST /api/scores
    API->>API: Bean Validation + regras cruzadas
    API->>DB: INSERT (CHECKs no banco)
    API-->>App: 201 {…, bestScore, newBest}
    App->>API: GET /api/scores/summary (atualiza o Histórico)
  end
```

## Onde cada responsabilidade mora

| Responsabilidade | Arquivo |
|---|---|
| Regras e estado da partida | `frontend/src/engine/GameEngine.js` |
| Funções puras de regra (gravity, pontos) | `frontend/src/engine/scoring.js` |
| Colisão, fixar peça, limpar linhas | `frontend/src/engine/board.js` |
| Formas e rotação das peças / wall kicks | `frontend/src/engine/tetrominoes.js`, `srs.js` |
| Sorteio (seed + 7-bag) | `frontend/src/engine/random.js` |
| Teclado → comandos, DAS/ARR | `frontend/src/input/InputController.js` |
| Desenho | `frontend/src/renderers/Renderer2D.js`, `drawMino.js` |
| Partículas | `frontend/src/effects/ParticleSystem.js` |
| Liga tudo ao React | `frontend/src/hooks/useGame.js` |
| API REST | `backend/.../score/ScoreController.java` |
| Regras de negócio do servidor | `backend/.../score/ScoreService.java`, `ScoreDtos.java` |
| Schema do banco | `backend/src/main/resources/db/migration/V*.sql` |

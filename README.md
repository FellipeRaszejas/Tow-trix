# Tow-trix

Tetris "time attack" com visual neon (2D agora, 3D em sprint futura).

- **frontend/**: React 19 + Vite (JavaScript). O engine do jogo é JS puro, sem React.
- **backend/**: Java 21 + Spring Boot 4.2 + Spring Data JPA + Flyway. Faz a API de scores.
- **database/** e **docker-compose.yml**: PostgreSQL local para desenvolvimento e testes.

```
Tow-trix/
├── docker-compose.yml          # PostgreSQL 17 local
├── docs/                       # plano de testes
├── wiki/                       # páginas da wiki (GitHub Wiki)
├── database/init/              # cria o banco de testes na 1ª subida
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/towtrix/
│       │   ├── TowTrixApplication.java
│       │   ├── config/         # CORS e tratamento de erros (ProblemDetail)
│       │   └── score/          # entidade, repository, service, controller, DTOs
│       ├── main/resources/
│       │   ├── application.properties
│       │   └── db/migration/   # migrações Flyway (V1__...)
│       └── test/               # integração com HTTP real + PostgreSQL real
└── frontend/
    ├── vite.config.js          # proxy /api -> localhost:8080
    └── src/
        ├── engine/             # regras do jogo (board, peças, SRS, 7-bag, GameEngine) + testes
        ├── renderers/          # Renderer2D (canvas), 3 temas, estilos de mino, padrões de daltonismo + testes
        ├── effects/            # ParticleSystem (simulação pura, decaimento exponencial) + testes
        ├── input/              # teclas/remapeamento, DAS/ARR (InputController), configurações, tela cheia + testes
        ├── api/                # cliente HTTP da API de scores
        ├── hooks/              # useGame (loop), useBestScore (API), useSettings (localStorage)
        └── components/         # HUD, overlay/menus, configurações, histórico, prévia de peça
```

## Documentação

- **Wiki:** páginas em [`wiki/`](wiki/Home.md) (arquitetura, regras, API, banco, testes, decisões, glossário), prontas para publicar no GitHub Wiki.
- **Plano de testes:** [`docs/plano-de-testes.md`](docs/plano-de-testes.md), com todos os casos, passos e resultado esperado.

## Pré-requisitos

| Ferramenta | Versão | Conferir com |
|---|---|---|
| Node.js | 20.19+ ou 22.12+ | `node -v` |
| JDK | 21 | `java -version` |
| Maven | 3.9+ | `mvn -v` |
| Docker Desktop | qualquer recente | `docker -v` |

Sem Docker, instale o PostgreSQL no Windows e rode como superusuário:

```sql
CREATE USER towtrix WITH PASSWORD 'towtrix';
CREATE DATABASE towtrix OWNER towtrix;
CREATE DATABASE towtrix_test OWNER towtrix;
```

## Rodar local (3 terminais)

```bash
# 1) Banco
docker compose up -d

# 2) Backend (porta 8080). O Flyway cria as tabelas sozinho.
cd backend
mvn spring-boot:run

# 3) Frontend (porta 5173)
cd frontend
npm install
npm run dev
```

Abra http://localhost:5173 e pressione **Enter**.

## Testes

```bash
cd frontend && npm test     # engine: Vitest
cd backend && mvn test      # API: precisa do PostgreSQL rodando (usa o banco towtrix_test)
```

Nenhum teste usa mock. O backend sobe um servidor HTTP de verdade, numa porta aleatória, e grava no PostgreSQL. O engine é determinístico por seed, então os testes do frontend não precisam de mock.

## API

| Método | Rota | Corpo | Resposta |
|---|---|---|---|
| `GET` | `/api/scores/best` | | `200 { "bestScore": 3000 }` |
| `GET` | `/api/scores/summary` | | `200 { totalMatches, bestScore, averageScore, totalLines, bestPiecesPerSecond, endReasons: { TIME_UP, BLOCK_OUT, LOCK_OUT, QUIT } }` |
| `POST` | `/api/scores` | ver abaixo | `201 { id, score, lines, maxCombo, endReason, piecesPlaced, holdsUsed, durationMs, createdAt, bestScore, newBest }` |

Corpo do `POST /api/scores`:

```json
{ "score": 1500, "lines": 12, "maxCombo": 3, "endReason": "TIME_UP",
  "piecesPlaced": 46, "holdsUsed": 4, "durationMs": 120000 }
```

`endReason`: `TIME_UP` (o tempo acabou), `BLOCK_OUT` (a peça nova não coube), `LOCK_OUT` (a peça travou acima do tabuleiro) ou `QUIT` (o jogador encerrou ou reiniciou pelo menu de pausa). Uma partida encerrada pelo menu sem nenhuma peça fixada não é enviada.

Erros de validação respondem `400` no formato ProblemDetail (RFC 9457, `application/problem+json`), com um campo `errors` que diz qual campo está errado e por quê:

```json
{ "status": 400, "title": "Bad Request", "detail": "Dados da partida inválidos.",
  "errors": { "comboConsistentWithLines": "maxCombo deve ser 0 ou menor que lines" } }
```

Limites aceitos: `score` de 0 a 10.000.000; `lines`, `maxCombo`, `piecesPlaced` e `holdsUsed` de 0 a 100.000; `durationMs` de 0 a 120.000.

Regras cruzadas (barram números impossíveis):
- `maxCombo` precisa ser 0 ou menor que `lines` (o combo n exige n + 1 limpezas seguidas).
- `lines × 10 ≤ piecesPlaced × 4`: cada linha consome 10 células e cada peça traz 4.
- `holdsUsed ≤ piecesPlaced + 1`: é 1 hold por peça fixada, e a peça que estava em jogo no fim também pode ter usado o hold.

## Variáveis de ambiente

| Onde | Variável | Padrão local |
|---|---|---|
| backend | `DB_URL` | `jdbc:postgresql://localhost:5432/towtrix` |
| backend | `DB_USERNAME` / `DB_PASSWORD` | `towtrix` / `towtrix` |
| backend | `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` |
| backend | `PORT` | `8080` (o Render define sozinho) |
| backend (testes) | `TEST_DB_URL` | `jdbc:postgresql://localhost:5432/towtrix_test` |
| frontend | `VITE_API_URL` | vazio (em dev o Vite faz proxy) |

## Controles (padrão; todos remapeáveis na tela **Configurações**)

| Tecla | Ação |
|---|---|
| ← → / A D | mover (segurar: desliza com DAS/ARR) |
| ↓ / S | soft drop (+1 ponto por célula; segurar repete) |
| ↑ / W | girar no sentido horário |
| Z | girar no sentido anti-horário |
| Espaço | hard drop (+2 pontos por célula) |
| C / Shift | hold (1 vez por peça) |
| P / Esc | pausa (Esc é fixo e não pode ser remapeado) |
| F | tela cheia |
| Enter | iniciar / jogar de novo |

Teclas, DAS (170 ms), ARR (50 ms), tema, padrões de daltonismo e partículas ficam salvos no `localStorage` (chave `towtrix.settings`), e tudo se configura na tela **Configurações**. Tab e Esc não podem ser atribuídos pela tela de controles.

## Decisões registradas

- Tabuleiro de 10x15 visível, com 2 linhas escondidas acima (spawn zone).
- Rotação SRS com wall kicks, randomizer 7-bag e RNG com seed (o engine é determinístico).
- Pontos por linhas: Single 100, Double 300, Triple 500, Tetris 800.
- Line clear instantâneo, com flash branco genérico (a animação de 3 s do documento foi removida).
- Partida de 120 s. A gravity cai de 1000 ms para 100 ms por linha, de forma linear com o tempo. A pausa congela o timer.
- Lock delay de 500 ms, reiniciado a cada movimento ou rotação bem-sucedidos com a peça apoiada (até 15 vezes). O contador de resets volta a zero quando a peça desce a uma linha nova. O soft drop não fixa a peça; o hard drop fixa na hora.
- Combo: cada limpeza seguida soma +50 × n (a 1ª limpeza é n = 0). Uma peça fixada sem limpar quebra o combo.
- Fila de 3 peças vindas do 7-bag. O hold pode ser usado 1 vez por peça e volta a valer quando uma peça é fixada; a peça que sai do hold nasce na posição e rotação de spawn. O ghost piece aparece como contorno tracejado onde o hard drop deixaria a peça.
- Ao terminar, a partida envia ao backend também `piecesPlaced`, `holdsUsed` e `durationMs`. A tela de game over mostra o PPS (peças por segundo).
- Input com DAS/ARR próprios (`InputController`), que ignora a repetição automática do sistema operacional. A última direção apertada vence; ao soltá-la, a direção oposta volta a valer com o DAS zerado. ARR 0 faz a peça ir direto até a parede.
- A pausa (RF19) congela o timer e mostra os atalhos atuais, com as opções Continuar, Reiniciar, Controles e Encerrar. O jogo também pausa sozinho quando a janela perde o foco.
- As configurações do jogador ficam no `localStorage`, como pede o documento. Dado salvo inválido ou corrompido volta ao padrão, sem quebrar o jogo.
- 3 temas (RF13), que trocam em tempo real o canvas (estilo do mino) e a interface (variáveis CSS por `[data-theme]`):
  - **Neon Dark** (padrão): centro luminoso e glow;
  - **Cyber**: bloco sólido com chanfro e linhas de scan;
  - **Minimal**: claro, cor chapada e sem glow.
- Daltonismo (RF14): cada peça ganha um padrão geométrico próprio (I listras, O círculo, T triângulo, S /, Z \\, J quadrado, L +). Os padrões valem no tabuleiro, na fila e no hold.
- Partículas (RF12): aparecem no hard drop (poeira) e na limpeza de linha (faíscas na cor de cada bloco). O brilho segue `e^(-t/220ms)`, há arrasto exponencial na velocidade e o total é limitado a 500 partículas. A simulação é pura e fica em `effects/`, para ser reaproveitada pelo Renderer3D.
- O painel **Histórico** mostra os agregados do servidor (`/summary`) e se atualiza a cada partida salva.
- Sem ranking e sem anti-cheat. O backend guarda as partidas e informa o maior score.
- Spring Boot 4.2 em vez de 3.x, porque o 3.5 saiu do suporte gratuito em 30/06/2026.
- Flyway em vez de `schema.sql`: as migrações ficam versionadas e o Hibernate só valida o schema.
- O backend é organizado por feature (`score/`), não por camada.
- Deploy: frontend na Vercel e backend + PostgreSQL no Render (sprint de deploy).

## Sprints

| # | Entrega | Status |
|---|---|---|
| 1 | Engine base (board, peças, SRS, 7-bag, gravity, hard/soft drop, line clear), Renderer2D, prévia da próxima peça, API de scores + recorde no HUD | ✅ |
| 2 | Timer de 120 s, curva de gravity, combos, lock delay de 500 ms; API salva `maxCombo` e `endReason` (migração V2) e devolve erros por campo | ✅ |
| 3 | Hold, ghost piece, fila de 3 peças; API salva estatísticas da partida (migração V3) com regras cruzadas | ✅ |
| 4 | Input: DAS/ARR, remapeamento de teclas, tela de pausa completa, tela cheia (F), pausa automática; API aceita `QUIT` (migração V4) | ✅ |
| 5 | Temas (Neon Dark, Cyber, Minimal), padrões de daltonismo, partículas; API `GET /api/scores/summary` + painel Histórico | ✅ |
| 6 | Áudio (BGM/SFX sintetizados, volumes separados) | |
| 7 | Renderer3D, troca 2D/3D em tempo real e fallback | |
| 8 | Mobile: layout responsivo, gestos e botões | |
| 9 | Deploy: Vercel + Render + CI no GitHub Actions | |

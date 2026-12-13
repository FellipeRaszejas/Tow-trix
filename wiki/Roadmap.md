# Roadmap

Cada sprint entrega frontend **e** backend juntos, já integrados e testados.

| # | Sprint | Frontend | Backend | Status |
|---|---|---|---|---|
| 1 | Núcleo jogável | Board, peças, SRS, 7-bag, gravity, drops, line clear, Renderer2D, próxima peça | `POST /api/scores`, `GET /best`, Flyway V1, CORS | ✅ |
| 2 | Contra o relógio | Timer de 120 s, curva de gravity, lock delay, combos | `maxCombo`, `endReason` (V2), erros por campo | ✅ |
| 3 | Mecânicas avançadas | Hold, ghost, fila de 3 | Estatísticas da partida + regras cruzadas (V3) | ✅ |
| 4 | Input | DAS/ARR, remapeamento, menu de pausa, tela cheia, pausa automática | `endReason` `QUIT` (V4) | ✅ |
| 5 | Visual | 3 temas, padrões de daltonismo, partículas | `GET /api/scores/summary` + painel Histórico | ✅ |
| 6 | Áudio | BGM/SFX sintetizados, volumes separados, `M` mudo (RF20) | a definir | ⏳ |
| 7 | 3D | Renderer3D (Three.js), câmera ajustável, troca 2D↔3D, fallback (RF15–16) | a definir | ⏳ |
| 8 | Mobile | Layout responsivo, gestos, botões na tela (RF18) | a definir | ⏳ |
| 9 | Deploy | Vercel, Render, CI/CD (RNF04) | Dockerfile, healthcheck, rate limit | ⏳ |

**Faltam 4 sprints (6 a 9).**

## Dívidas e melhorias conhecidas

| Item | Onde | Observação |
|---|---|---|
| CI no GitHub Actions | repo | Pode ser antecipado: hoje o backend só é compilado na máquina do desenvolvedor |
| Maven Wrapper (`mvnw`) | backend | Remove a necessidade de ter o Maven instalado |
| Rate limit no POST | backend | Antes do deploy público |
| Prefixos de Fullscreen para Safari iOS | frontend | Sprint 8 |
| Testes E2E (Playwright) | repo | Ver [[CI e Deploy|CI-e-Deploy]] |

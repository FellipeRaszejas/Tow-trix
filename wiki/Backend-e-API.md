# Backend e API

Java 21 + Spring Boot 4.2 (Spring MVC, Spring Data JPA, Bean Validation, Flyway), com o código organizado por feature:

```
backend/src/main/java/com/towtrix/
├── TowTrixApplication.java
├── config/
│   ├── CorsProperties.java       # origens permitidas (CORS_ALLOWED_ORIGINS)
│   ├── WebConfig.java            # CORS só em /api/**, só GET e POST
│   └── ApiExceptionHandler.java  # ProblemDetail + campo "errors" por campo
└── score/
    ├── ScoreController.java      # rotas REST
    ├── ScoreService.java         # regras (recorde, resumo)
    ├── ScoreRepository.java      # consultas (agregados rodam no banco)
    ├── ScoreEntry.java           # entidade JPA
    ├── ScoreDtos.java            # contratos JSON + validação
    └── EndReason.java            # TIME_UP, BLOCK_OUT, LOCK_OUT, QUIT
```

## Endpoints

### `GET /api/scores/best`

```json
200 { "bestScore": 3000 }
```

### `GET /api/scores/summary`

```json
200 {
  "totalMatches": 42, "bestScore": 3000, "averageScore": 1210, "totalLines": 380,
  "bestPiecesPerSecond": 2.85,
  "endReasons": { "TIME_UP": 30, "BLOCK_OUT": 7, "LOCK_OUT": 1, "QUIT": 4 }
}
```

- `averageScore` é arredondado; `bestPiecesPerSecond` vem com 2 casas e ignora partidas sem estatísticas ou com duração 0.
- `endReasons` sempre traz as 4 chaves.

### `POST /api/scores`

```json
{ "score": 1500, "lines": 12, "maxCombo": 3, "endReason": "TIME_UP",
  "piecesPlaced": 46, "holdsUsed": 4, "durationMs": 120000 }
```

Resposta `201 Created`, com `Location: /api/scores/{id}`:

```json
{ "id": 43, "score": 1500, "lines": 12, "maxCombo": 3, "endReason": "TIME_UP",
  "piecesPlaced": 46, "holdsUsed": 4, "durationMs": 120000,
  "createdAt": "2026-12-13T23:10:00Z", "bestScore": 3000, "newBest": false }
```

`newBest` só é `true` se o score for **maior** que o recorde anterior (empate não conta).

## Validação

| Campo | Regra |
|---|---|
| `score` | obrigatório, 0 a 10.000.000 |
| `lines`, `maxCombo`, `piecesPlaced`, `holdsUsed` | obrigatórios, 0 a 100.000 |
| `durationMs` | obrigatório, 0 a 120.000 (duração da partida) |
| `endReason` | obrigatório, um dos 4 valores |
| **Regra cruzada** `comboConsistentWithLines` | `maxCombo == 0` ou `maxCombo < lines` |
| **Regra cruzada** `linesConsistentWithPieces` | `lines × 10 ≤ piecesPlaced × 4` |
| **Regra cruzada** `holdsConsistentWithPieces` | `holdsUsed ≤ piecesPlaced + 1` |

As regras cruzadas são fatos matemáticos do jogo: barram números impossíveis, mas **não** são um anti-cheat (o cliente ainda pode inventar uma partida possível). Ver [[Decisões Técnicas|Decisoes-Tecnicas]].

## Erros (RFC 9457 — ProblemDetail)

```json
400 Content-Type: application/problem+json
{ "type": "about:blank", "title": "Bad Request", "status": 400,
  "detail": "Dados da partida inválidos.", "instance": "/api/scores",
  "errors": { "linesConsistentWithPieces": "lines impossível para a quantidade de piecesPlaced" } }
```

JSON malformado ou `endReason` desconhecido também respondem `400` em ProblemDetail, mas sem `errors`: o corpo nem chega a ser convertido.

## Segurança

- **CORS:** só as origens em `CORS_ALLOWED_ORIGINS`, só `GET`/`POST` e só os headers `Content-Type`/`Accept`. Origem desconhecida recebe `403` no preflight.
- **Credenciais** só por variável de ambiente (`DB_PASSWORD` etc.); nada fixo no `application.properties`.
- **Defesa em profundidade:** os limites da API também existem como `CHECK` no banco.

## Configuração

| Variável | Padrão local |
|---|---|
| `DB_URL` | `jdbc:postgresql://localhost:5432/towtrix` |
| `DB_USERNAME` / `DB_PASSWORD` | `towtrix` / `towtrix` |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` |
| `PORT` | `8080` |
| `TEST_DB_URL` (testes) | `jdbc:postgresql://localhost:5432/towtrix_test` |

# Testes

## Estratégia

**Sem mocks.** As dependências usadas nos testes são reais:
- **Frontend:** o engine é determinístico (seed), então os testes usam o `GameEngine` de verdade. O `InputController` é testado mandando comandos para o engine real e conferindo onde a peça foi parar.
- **Backend:** cada teste sobe o servidor HTTP numa porta aleatória e grava num **PostgreSQL real** (`towtrix_test`). A requisição passa por controller, validação, service, JPA, Flyway e banco.

| Camada | Ferramenta | Quantidade | Comando |
|---|---|---|---|
| Engine, input, configurações, partículas, temas | Vitest | 129 | `cd frontend; npm test` |
| API + banco | JUnit 5 + Spring Boot Test + `java.net.http.HttpClient` | 26 | `cd backend; mvn test` |
| Interface, visual, navegadores | Manual | ver plano | [`docs/plano-de-testes.md`](../blob/master/docs/plano-de-testes.md) |

## O que cada suíte cobre

**Frontend (`src/**/__tests__/`)**

| Arquivo | Cobre |
|---|---|
| `tetrominoes.test.js` | 7 peças, 4 minos, rotação, estados SRS |
| `board.test.js` | Tamanho, bordas, colisão, fixar, limpar linhas (inclusive não vizinhas) |
| `random.test.js` | Seed determinística, faixa do RNG, 7-bag |
| `GameEngine.test.js` | Ciclo de vida, gravity, pausa, drops, wall kick, pontos por linha, block out |
| `sprint2.test.js` | Curva de gravity, timer, lock delay e resets, combos |
| `sprint3.test.js` | Fila de 3, hold, ghost, estatísticas + partida automática de até 500 peças verificando as regras cruzadas do backend |
| `InputController.test.js` | DAS/ARR, prioridade de direção, repetição do SO, soft drop contínuo, `quit()` |
| `settings.test.js` | Remapeamento, teclas reservadas, parse de dado corrompido/antigo |
| `ParticleSystem.test.js` | Dispersão, decaimento `1/e` por TAU, teto, determinismo |
| `themes.test.js` | 3 temas com 7 cores distintas, 7 padrões distintos |

**Backend (`ScoreApiIntegrationTest`)**: recorde, criação (`201` + `Location`), empate, validação de cada campo, 3 regras cruzadas e seus limites exatos, JSON malformado, enum inválido, CORS permitido/bloqueado, resumo vazio/agregado/arredondado, `QUIT`.

## Testes manuais

O **[Plano de Testes](../blob/master/docs/plano-de-testes.md)** lista todos os casos com pré-condição, passos e resultado esperado, rastreados aos requisitos (RF/RNF). A coluna **Auto** mostra o que já é coberto pelas suítes acima.

## Boas práticas adotadas

- Um teste novo para cada bug encontrado (ex.: cores das partículas lidas depois da limpeza da linha).
- Teste no limite exato da regra: o valor aceito **e** o primeiro recusado (ex.: 25 peças aceitas, 24 recusadas para 10 linhas).
- Nomes de teste em português descrevendo o comportamento esperado.

# Tow-trix — Wiki

**Tow-trix** é um Tetris "time attack" para navegador, com visual neon: o jogador tem **2 minutos** para fazer o máximo de pontos, e a velocidade aumenta com o tempo. O jogo roda inteiro no navegador. Um backend em Java guarda as partidas e calcula recorde e estatísticas.

| | |
|---|---|
| **Frontend** | React 19 + Vite (JavaScript), Canvas 2D |
| **Backend** | Java 21 + Spring Boot 4.2 + Spring Data JPA + Flyway |
| **Banco** | PostgreSQL |
| **Testes** | Vitest (frontend) e testes de integração com HTTP real + PostgreSQL real (backend), **sem mocks** |
| **Deploy (planejado)** | Vercel (frontend) e Render (backend + banco) |
| **Status** | Sprints 1 a 5 de 9 concluídas |

## Páginas

**Visão geral**
- [[Arquitetura]]: como as partes conversam e por que o engine é separado da tela
- [[Regras do Jogo|Regras-do-Jogo]]: tabuleiro, pontuação, timer, lock delay, combos
- [[Roadmap]]: sprints entregues e pendentes

**Código**
- [[Frontend]]: pastas, módulos, game loop, input, renderers, efeitos
- [[Backend e API|Backend-e-API]]: endpoints, contratos JSON, validação, erros
- [[Banco de Dados|Banco-de-Dados]]: tabela, migrações Flyway, constraints

**Uso e qualidade**
- [[Como Rodar|Como-Rodar]]: ambiente local passo a passo (Windows)
- [[Configurações e Controles|Configuracoes-e-Controles]]: teclas, DAS/ARR, temas, acessibilidade
- [[Testes]]: estratégia, como rodar e o plano de testes manual
- [[CI e Deploy|CI-e-Deploy]]: GitHub Actions propostos e o plano de deploy

**Referência**
- [[Decisões Técnicas|Decisoes-Tecnicas]]: o que foi decidido, por quê e quais alternativas foram descartadas
- [[Glossário|Glossario]]: SRS, 7-bag, DAS, ARR, lock delay, PPS, ProblemDetail…

## Resumo dos requisitos

| Grupo | Requisitos | Status |
|---|---|---|
| Mecânica central | RF01–RF10 | ✅ |
| Visual e acessibilidade | RF11–RF14 | ✅ |
| 3D e troca 2D/3D | RF15–RF16 | ⏳ Sprint 7 |
| Controles desktop | RF17 | ✅ |
| Mobile | RF18 | ⏳ Sprint 8 |
| Pausa | RF19 | ✅ |
| Áudio | RF20 | ⏳ Sprint 6 |
| Não funcionais | RNF01–RNF04 | RNF01/RNF03 ✅ · RNF02 parcial · RNF04 ⏳ Sprint 9 |

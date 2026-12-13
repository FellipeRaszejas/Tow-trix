# Decisões Técnicas

Formato: **decisão** · motivo · alternativa descartada. *(F) = fato documentado · (R) = recomendação · (O) = opinião técnica.*

## Produto e regras

| # | Decisão | Motivo | Descartado |
|---|---|---|---|
| D01 | Tabuleiro 10×15 visível **+ 2 linhas escondidas** | Sem espaço acima, a peça nasceria já dentro do tabuleiro (R) | Spawn direto na área visível |
| D02 | **SRS** com wall kicks | Padrão da Tetris Guideline (F) | Kicks próprios |
| D03 | **7-bag** | Padrão da Guideline; evita sequências injustas (F) | Sorteio totalmente aleatório |
| D04 | Line clear **instantâneo** + flash genérico | 3 s parado a cada limpeza atrapalha um modo contra o relógio (O); decidido com o dono do projeto | Animação de 3000 ms do documento |
| D05 | Lock delay 500 ms / 15 resets | Valores da Guideline (F) | Fixar ao encostar (Sprint 1) |
| D06 | Pausa em `P`/`Esc`, tela cheia em `F` | Os navegadores usam o `Esc` para sair da tela cheia (F); `Tab` é a navegação por teclado (acessibilidade) | `Esc` = menu e `Tab` = tela cheia (documento) |
| D07 | Sem ranking e sem anti-cheat | Escopo do produto; o cálculo no cliente pode ser forjado (F), e validar de verdade exigiria replay no servidor | Pontuações "auditadas" |
| D08 | Regras cruzadas na API | Barram números impossíveis a custo zero (R) | Só limites por campo |
| D09 | `QUIT` sem peças fixadas não é salvo | Não há partida a registrar (R) | Salvar tudo |

## Arquitetura e stack

| # | Decisão | Motivo | Descartado |
|---|---|---|---|
| A01 | **React + Vite em JS** | Escolha do dono do projeto | Vanilla JS (documento), TypeScript |
| A02 | Engine em JS puro, separado da tela | Testável, permite trocar 2D↔3D sem perder a partida (documento + R) | Lógica dentro de componentes React |
| A03 | Engine **determinístico** (seed) | Testes sem mock; replay possível no futuro (R) | `Math.random()` direto |
| A04 | **Fixed timestep** de 1/60 s | O jogo roda igual com qualquer FPS (RNF01) (R) | Lógica presa ao `requestAnimationFrame` |
| A05 | **Spring Boot 4.2** | O suporte gratuito do 3.5 terminou em 30/06/2026 (F) | Spring Boot 3 (documento) |
| A06 | **Flyway** em vez de `schema.sql` | Migrações versionadas; `ddl-auto=validate` (R) | `schema.sql`, `ddl-auto=update` |
| A07 | Pacotes por **feature** (`score/`) | Mais simples para um domínio pequeno (O) | Pacotes por camada |
| A08 | **ProblemDetail** (RFC 9457) + `errors` | Formato padrão de erro HTTP (F) | JSON de erro próprio |
| A09 | Testes **sem mocks** | Preferência do projeto; testam a integração real (R) | Mockito, MockMvc |
| A10 | PostgreSQL (dev e produção) | O mesmo banco em todos os ambientes evita surpresas (R) | H2 nos testes, MySQL |
| A11 | Configurações no **localStorage** | Pedido do documento; sem login, o servidor não agregaria nada (R) | Salvar no backend |
| A12 | `ParticleSystem` puro, em unidades de célula | Serve ao 2D e ao 3D e é testável (R) | Partículas dentro do Renderer2D |
| A13 | *(proposta, Sprint 6)* SFX sintetizados com Web Audio | Elimina o risco de licença (RNF03) (R); a BGM (sintetizada ou faixa CC0) ainda será decidida | Arquivos `.wav`/`.mp3` |

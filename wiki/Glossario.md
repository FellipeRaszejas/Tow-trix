# Glossário

## Termos do jogo

| Termo | Significado |
|---|---|
| **Tetrominó / peça** | Peça formada por 4 blocos (I, O, T, S, Z, J, L) |
| **Mino** | Cada um dos 4 blocos de uma peça |
| **Spawn / spawn zone** | Onde a peça nasce; aqui, 2 linhas escondidas acima do tabuleiro |
| **Gravity** | Queda automática da peça; aqui, o intervalo entre quedas encurta com o tempo |
| **Soft drop** | Descer a peça mais rápido, sem fixar |
| **Hard drop** | Derrubar e fixar a peça na hora |
| **Lock / lock delay** | Fixar a peça no tabuleiro / tempo de espera antes de fixar quando ela encosta |
| **Move reset** | Regra que reinicia o lock delay a cada movimento ou rotação (até 15 vezes) |
| **Ghost piece** | Contorno que mostra onde a peça vai cair |
| **Hold** | Guardar a peça atual para usar depois (1 vez por peça) |
| **Next queue** | Fila das próximas peças |
| **Line clear** | Linha completa que é removida |
| **Single / Double / Triple / Tetris** | Limpar 1 / 2 / 3 / 4 linhas de uma vez |
| **Combo** | Limpar linhas em peças seguidas |
| **Block out** | Fim de jogo: a peça nova nasce em cima de blocos |
| **Lock out** | Fim de jogo: a peça fixa inteira acima da área visível |
| **SRS** | *Super Rotation System*: regras oficiais de rotação, com wall kicks |
| **Wall kick** | Deslocar a peça ao girar, para ela caber perto de paredes ou blocos |
| **7-bag** | Sorteio em "sacos" com as 7 peças embaralhadas, sem repetir |
| **DAS** | *Delayed Auto Shift*: atraso até a peça começar a deslizar ao segurar ←/→ |
| **ARR** | *Auto Repeat Rate*: intervalo entre os passos do deslize automático |
| **PPS** | *Pieces Per Second*: peças fixadas por segundo (métrica de velocidade) |
| **Tetris Guideline** | Conjunto de regras oficiais usado pelos Tetris modernos |

## Termos técnicos

| Termo | Significado |
|---|---|
| **Engine** | Núcleo com as regras e o estado do jogo, sem nenhuma parte visual |
| **Snapshot** | Cópia somente-leitura do estado, entregue aos renderers |
| **Renderer** | Quem desenha o snapshot na tela (2D com Canvas; 3D com WebGL na Sprint 7) |
| **Fixed timestep** | A lógica avança em passos de tempo fixos, independente do FPS |
| **Seed / RNG** | Semente do gerador de números aleatórios; a mesma seed gera a mesma sequência |
| **Determinístico** | Mesmas entradas → sempre o mesmo resultado |
| **Decaimento exponencial** | Valor que cai uma fração fixa por unidade de tempo (`e^(−t/τ)`), como a descarga de um capacitor num circuito RC |
| **`devicePixelRatio`** | Quantos pixels físicos existem por pixel CSS; usado para o canvas ficar nítido |
| **ProblemDetail** | Formato padrão de erro HTTP em JSON (RFC 9457) |
| **Bean Validation** | Validação por anotações (`@NotNull`, `@Min`, `@AssertTrue`…) |
| **Flyway / migração** | Ferramenta e scripts SQL versionados que evoluem o schema do banco |
| **CORS** | Regra do navegador que controla qual site pode chamar uma API em outro domínio |
| **Preflight** | Requisição `OPTIONS` que o navegador envia antes, para perguntar se o CORS permite a chamada |
| **Mock** | Objeto falso que simula uma dependência nos testes (não usado neste projeto) |
| **Teste de integração** | Teste que passa por várias camadas reais (HTTP → banco) |
| **Service container** | Serviço (ex.: PostgreSQL) que o GitHub Actions sobe junto com o job |

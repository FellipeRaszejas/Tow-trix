# Regras do Jogo

## Objetivo

Fazer o máximo de pontos em **120 segundos**. Não há fases: a velocidade cresce continuamente até o fim (RF08).

## Tabuleiro (RF01)

- **10 colunas × 15 linhas visíveis.**
- Mais **2 linhas escondidas** acima: a *spawn zone*, onde a peça nasce. A parte de baixo da peça já aparece na 1ª linha visível.
- Coordenadas internas: `y = 0` é o topo, contando as linhas escondidas (17 no total).

## Peças (RF02)

As 7 peças clássicas (I, O, T, S, Z, J, L), cada uma com 4 blocos (*minos*).

- **Sorteio:** 7-bag. As 7 peças saem embaralhadas, sem repetir; quando acabam, um novo "saco" é embaralhado. Nunca há mais de 12 peças entre duas iguais.
- **Rotação:** SRS (Super Rotation System), o padrão da Tetris Guideline, com **wall kicks** (RF07). Ao girar, o jogo testa até 5 deslocamentos em ordem e usa o primeiro que couber. A peça I tem tabela própria; a O não gira de fato.

## Queda (RF06)

| Conceito | Regra |
|---|---|
| Gravity | Intervalo entre quedas = `1000 − 900 × (tempo jogado / 120 s)` ms. Ou seja, 1000 ms no início, 550 ms na metade e 100 ms no fim |
| Soft drop | Desce 1 linha, **+1 ponto**. Segurando, repete a cada 50 ms. **Não fixa** a peça |
| Hard drop | Vai até o fundo e **fixa na hora**, **+2 pontos por linha** descida |
| Lock delay | Peça apoiada fixa depois de **500 ms**. Mover ou girar com sucesso reinicia o tempo, **até 15 vezes**; quando a peça chega a uma linha mais baixa, o contador de resets zera |

## Hold, fila e ghost (RF03–RF05)

- **Fila:** mostra as **3** próximas peças.
- **Hold** (`C`/`Shift`): guarda a peça atual (ou troca com a guardada). Só **1 vez por peça**; volta a valer quando uma peça é fixada. A peça que sai do hold nasce no topo, sem rotação.
- **Ghost:** contorno tracejado onde a peça cairia com hard drop.

## Pontuação (RF09)

| Evento | Pontos |
|---|---|
| Single (1 linha) | 100 |
| Double (2) | 300 |
| Triple (3) | 500 |
| Tetris (4) | 800 |
| Combo | +50 × n |
| Soft drop | +1 por célula |
| Hard drop | +2 por célula |

**Combo:** cada peça que limpa linhas logo depois de outra que também limpou aumenta n (a 1ª limpeza da sequência é n = 0). Uma peça fixada **sem** limpar quebra a sequência.

Exemplo: Double (300) → Double (300 + 50) → Single (100 + 100) → peça sem limpar → Single (100) = **950** pontos de linhas.

## Fim de jogo (RF10)

| Motivo | Quando | Mensagem |
|---|---|---|
| `TIME_UP` | O cronômetro zerou | "Tempo esgotado!" |
| `BLOCK_OUT` | A peça nova nasce em cima de blocos | "Tabuleiro cheio: a peça não coube." |
| `LOCK_OUT` | A peça foi fixada inteira na spawn zone (acima da área visível) | "Peça travou acima do tabuleiro." |
| `QUIT` | O jogador encerrou ou reiniciou pelo menu de pausa | "Partida encerrada pelo menu." |

Uma partida `QUIT` sem nenhuma peça fixada **não** é enviada ao servidor.

## Estatísticas da partida

| Campo | Significado |
|---|---|
| `piecesPlaced` | Peças fixadas |
| `holdsUsed` | Quantas vezes o hold foi usado |
| `durationMs` | Tempo jogado (pausa não conta) |
| PPS | *Pieces per second* = `piecesPlaced / (durationMs / 1000)`, métrica de velocidade do Tetris competitivo |

## Linha completa (RF11) — decisão da Sprint 1

O documento original pedia 3 s de animação com a gravidade congelada. Para o modo contra o relógio, isso foi trocado por **remoção instantânea** com um flash branco curto (300 ms) e partículas. Ver [[Decisões Técnicas|Decisoes-Tecnicas]].

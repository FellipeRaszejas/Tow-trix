# Configurações e Controles

Tudo se configura na tela **Configurações** (pela tela inicial, pela pausa ou pelo game over) e fica salvo no navegador (`localStorage`, chave `towtrix.settings`).

## Teclas padrão

| Ação | Teclas |
|---|---|
| Mover | `←` `→` / `A` `D` |
| Soft drop | `↓` / `S` |
| Hard drop | `Espaço` |
| Girar ↻ | `↑` / `W` |
| Girar ↺ | `Z` |
| Hold | `C` / `Shift` |
| Pausar | `P` / `Esc` (o `Esc` é fixo) |
| Tela cheia | `F` |
| Iniciar / jogar de novo | `Enter` |

### Regras do remapeamento

- Cada tecla só pode estar em uma ação: atribuí-la a outra ação tira ela da anterior.
- Toda ação tem pelo menos 1 tecla, por isso o "×" some quando sobra só uma.
- `Tab` (navegação por teclado) e `Esc` (cancelar e sair da tela cheia) são **reservadas**.
- As teclas são identificadas pela posição física (`event.code`), então WASD funciona igual em teclado ABNT2 e US.

## DAS e ARR

| Ajuste | Padrão | Faixa | O que é |
|---|---|---|---|
| DAS | 170 ms | 50–500 | Atraso entre o 1º movimento e o início do deslize automático |
| ARR | 50 ms | 0–200 | Intervalo entre cada passo do deslize; **0 = vai direto até a parede** |

## Visual

| Opção | Valores | Requisito |
|---|---|---|
| Tema | **Neon Dark** (padrão), **Cyber**, **Minimal** | RF13 |
| Padrões nas peças | liga/desliga | RF14 |
| Partículas | liga/desliga | RF12 |

### Padrões de daltonismo

| Peça | Padrão |
|---|---|
| I | listras horizontais |
| O | círculo |
| T | triângulo |
| S | diagonal `/` |
| Z | diagonal `\` |
| J | quadrado vazado |
| L | sinal `+` |

Como testar: Chrome DevTools → **Rendering** → *Emulate vision deficiencies*.

## Pausa e acessibilidade

- A pausa congela o timer e mostra os atalhos **atuais** (já com o remapeamento).
- O jogo pausa sozinho quando a janela perde o foco ou a aba fica oculta, e solta as teclas que estavam seguradas.
- Com "reduzir movimento" ativo no sistema, o timer vermelho não pulsa.
- Os menus funcionam por teclado (`Tab`/`Enter`) e mostram o foco.

## Robustez

Configuração corrompida, de versão desconhecida ou com valores fora da faixa volta ao padrão sem quebrar o jogo. Configurações salvas antes da Sprint 5 mantêm as teclas e recebem o visual padrão. Se o navegador bloquear o armazenamento, as mudanças valem só na aba atual, e um aviso aparece.

# Plano de Testes — Tow-trix

> Versão: Sprints 1 a 5 concluídas · Atualizado em 13/12/2026
> Escopo: tudo o que está implementado hoje. Áudio, 3D, mobile e deploy entram quando as sprints 6–9 forem entregues.

## 1. Como usar este documento

Cada caso tem um **ID**, a **pré-condição** (o estado antes do teste), os **passos** e o **resultado esperado**. A coluna **Auto** diz se o caso já tem teste automatizado:

| Auto | Significado |
|---|---|
| ✅ V | Coberto por teste Vitest (frontend: `npm test`) |
| ✅ I | Coberto por teste de integração do backend (`mvn test`) |
| — | Só manual (interface, visual ou navegador) |

Mesmo com teste automatizado, vale executar o caso manual pelo menos uma vez, porque o teste automático confere a regra e o manual confere o que o jogador vê.

**Registro do resultado:** para cada caso, anote `OK`, `FALHOU` (com o que aconteceu de diferente) ou `BLOQUEADO` (quando não deu para executar, por exemplo com o backend fora do ar).

### Ambiente padrão

| Item | Valor |
|---|---|
| Banco | PostgreSQL local com os bancos `towtrix` e `towtrix_test` |
| Backend | `cd backend; $env:DB_PASSWORD="..."; mvn spring-boot:run` → http://localhost:8080 |
| Frontend | `cd frontend; npm run dev` → http://localhost:5173 |
| Navegadores | Chrome/Edge (Chromium), Firefox e, se tiver acesso, Safari |
| Estado limpo | DevTools → Application → Local Storage → apagar `towtrix.settings`; no banco, `TRUNCATE score_entry;` quando o caso pedir |

### Valores de referência (regras do jogo)

| Regra | Valor |
|---|---|
| Tabuleiro | 10 colunas × 15 linhas visíveis (+2 escondidas acima, a spawn zone) |
| Duração da partida | 120 s (2:00) |
| Gravity | de 1000 ms a 100 ms por linha, linear ao longo dos 120 s |
| Lock delay | 500 ms, com até 15 resets por movimento ou rotação |
| Pontos por linha | Single 100 · Double 300 · Triple 500 · Tetris 800 |
| Combo | +50 × n (n = limpezas seguidas depois da primeira) |
| Soft drop / hard drop | +1 / +2 pontos por célula descida |
| DAS / ARR padrão | 170 ms / 50 ms |
| Fila de próximas | 3 peças |

---

## 2. Engine e regras do jogo

### 2.1 Tabuleiro e peças (RF01, RF02)

| ID | Pré-condição | Passos | Resultado esperado | Auto |
|---|---|---|---|---|
| ENG-01 | Tela inicial | Contar as colunas e linhas da grade | 10 colunas × 15 linhas visíveis | ✅ V |
| ENG-02 | Partida iniciada | Observar as primeiras 7 peças (hard drop em cada uma) | Saem as 7 peças (I, O, T, S, Z, J, L), cada uma com 4 blocos e cor própria, sem repetir dentro do grupo de 7 (7-bag) | ✅ V |
| ENG-03 | Partida iniciada | Observar onde cada peça nasce | A peça aparece centralizada no topo, com a parte de baixo já na 1ª linha visível | ✅ V |
| ENG-04 | Peça ativa | Mover para a esquerda até não andar mais | A peça para encostada na borda e não atravessa nem some | ✅ V |
| ENG-05 | Peça ativa | Mover para a direita até não andar mais | Mesmo comportamento na borda direita | ✅ V |
| ENG-06 | Peça ativa ao lado de blocos fixados | Tentar mover para dentro dos blocos | O movimento não acontece | ✅ V |
| ENG-07 | Partida iniciada | Pressionar `↑` 4 vezes | A peça gira 90° no sentido horário a cada toque e volta à orientação original | ✅ V |
| ENG-08 | Partida iniciada | Pressionar `Z` | A peça gira no sentido anti-horário | ✅ V |
| ENG-09 | Peça O ativa | Girar | A peça O não sai do lugar | ✅ V |

### 2.2 Wall kick / SRS (RF07)

| ID | Pré-condição | Passos | Resultado esperado | Auto |
|---|---|---|---|---|
| SRS-01 | Peça T vertical encostada na parede direita | Girar | A peça é empurrada para dentro e a rotação acontece (não é cancelada) | ✅ V |
| SRS-02 | Peça I vertical encostada na parede esquerda | Girar para horizontal | A peça é deslocada para caber e a rotação acontece | — |
| SRS-03 | Peça encaixada num buraco sem espaço em nenhuma direção | Girar | A rotação é recusada e a peça continua como estava | — |

### 2.3 Queda, drops e lock delay (RF06)

| ID | Pré-condição | Passos | Resultado esperado | Auto |
|---|---|---|---|---|
| DRP-01 | Partida recém-iniciada | Não tocar em nada por 3 s | A peça desce cerca de 1 linha por segundo | ✅ V |
| DRP-02 | Partida com ~100 s jogados | Observar a queda | A peça cai bem mais rápido (perto de 100–250 ms por linha) | ✅ V |
| DRP-03 | Peça ativa no alto | Pressionar `↓` 5 vezes | A peça desce 5 linhas e o score sobe 5 pontos | ✅ V |
| DRP-04 | Peça ativa no alto | Pressionar `Espaço` | A peça vai direto ao fundo (ou até os blocos), fixa na hora e o score sobe 2 × linhas descidas | ✅ V |
| DRP-05 | Peça encostada no fundo | Esperar sem tocar | A peça fixa cerca de 0,5 s depois de encostar | ✅ V |
| DRP-06 | Peça encostada no fundo | Mover para os lados a cada ~0,4 s | A peça continua solta enquanto o jogador move (o lock delay reinicia) | ✅ V |
| DRP-07 | Peça encostada no fundo | Mover para os lados mais de 15 vezes seguidas | Depois do 15º reset, a peça fixa mesmo com o jogador mexendo | ✅ V |
| DRP-08 | Peça encostada no fundo | Pressionar `↓` | A peça não fixa na hora; fixa só quando o lock delay acaba | ✅ V |

### 2.4 Limpeza de linha, pontuação e combo (RF09, RF11)

| ID | Pré-condição | Passos | Resultado esperado | Auto |
|---|---|---|---|---|
| LIN-01 | Linha com 9 de 10 células cheias | Completar a linha | A linha some na hora, as de cima descem, há um flash branco, o texto `+100` aparece e LINHAS sobe 1 | ✅ V |
| LIN-02 | 2 linhas quase completas | Completar as 2 de uma vez | +300 pontos | ✅ V |
| LIN-03 | 3 linhas quase completas | Completar as 3 de uma vez (com a peça I) | +500 pontos | ✅ V |
| LIN-04 | 4 linhas quase completas | Completar as 4 de uma vez (Tetris, peça I) | +800 pontos | ✅ V |
| LIN-05 | — | Limpar linhas com 2 peças seguidas | A 2ª limpeza soma +50 e mostra `COMBO ×1 +…`; no HUD, COMBO = ×1 em amarelo | ✅ V |
| LIN-06 | Combo ativo | Fixar uma peça sem limpar nada | COMBO volta para "—" | ✅ V |
| LIN-07 | Linhas não vizinhas completas ao mesmo tempo | Completar | Só as linhas completas somem; a linha incompleta do meio fica | ✅ V |

### 2.5 Fila, hold e ghost (RF03, RF04, RF05)

| ID | Pré-condição | Passos | Resultado esperado | Auto |
|---|---|---|---|---|
| NXT-01 | Partida iniciada | Olhar o painel PRÓXIMAS | 3 peças em ordem; a primeira, maior, é a próxima a entrar | ✅ V |
| NXT-02 | — | Fazer hard drop | A peça que estava em 1º na fila entra no jogo e a fila anda | ✅ V |
| HLD-01 | Hold vazio | Pressionar `C` | A peça atual vai para o HOLD e entra a próxima da fila | ✅ V |
| HLD-02 | Hold já usado nesta peça | Pressionar `C` de novo | Nada acontece e a peça no HOLD aparece apagada | ✅ V |
| HLD-03 | Hold com peça e uma peça nova em jogo | Pressionar `Shift` | As peças trocam; a que sai do hold nasce no topo, sem rotação | ✅ V |
| HLD-04 | Hold usado | Fixar a peça | O HOLD volta a ficar aceso (disponível) | ✅ V |
| GST-01 | Peça ativa | Observar o tabuleiro | Aparece um contorno tracejado da cor da peça onde ela vai cair | ✅ V |
| GST-02 | Ghost visível | Mover e girar a peça | O ghost acompanha a coluna e a rotação | — |
| GST-03 | Ghost visível | Hard drop | A peça fixa exatamente onde o ghost estava | ✅ V |

### 2.6 Timer e fim de jogo (RF08, RF10)

| ID | Pré-condição | Passos | Resultado esperado | Auto |
|---|---|---|---|---|
| TMR-01 | Partida iniciada | Observar TEMPO | Começa em 2:00 e diminui 1 por segundo | ✅ V |
| TMR-02 | Faltando ≤ 10 s | Observar TEMPO | O número fica vermelho e pulsa (com "reduzir movimento" ativado no sistema, não pulsa) | — |
| TMR-03 | Partida em andamento | Deixar o tempo zerar | Game Over com a mensagem "Tempo esgotado!" | ✅ V |
| TMR-04 | — | Empilhar peças até o topo | Game Over com "Tabuleiro cheio: a peça não coube." (BLOCK_OUT) ou, se a peça travar inteira acima da área visível, "Peça travou acima do tabuleiro." (LOCK_OUT) | ✅ V |
| TMR-05 | Game Over | Ver a tela | Mostra pontos, linhas, combo máximo, peças, PPS e holds | — |

---

## 3. Controles e input (RF17)

| ID | Pré-condição | Passos | Resultado esperado | Auto |
|---|---|---|---|---|
| INP-01 | Partida iniciada | Usar `A`/`D`/`S`/`W` | O resultado é o mesmo das setas | ✅ V |
| INP-02 | Peça no centro | Tocar `←` rapidamente (< 0,17 s) | Move só 1 coluna | ✅ V |
| INP-03 | Peça no centro | Segurar `←` | Move 1 coluna, espera ~0,17 s (DAS) e então desliza 1 coluna a cada ~50 ms (ARR) até a parede | ✅ V |
| INP-04 | Segurando `←` | Apertar `→` sem soltar a `←` | A peça passa a ir para a direita (a última tecla vence) | ✅ V |
| INP-05 | Segurando as duas | Soltar `→` | A peça volta a ir para a esquerda depois de um novo DAS | ✅ V |
| INP-06 | — | Segurar `Espaço` | Só 1 hard drop; para outro, é preciso soltar e apertar de novo | ✅ V |
| INP-07 | — | Segurar `↓` | A peça desce continuamente, cerca de 1 linha a cada 50 ms | ✅ V |
| INP-08 | Página com rolagem | Usar setas e espaço durante o jogo | A página não rola | — |
| INP-09 | Partida em andamento | Pressionar `F` | Entra em tela cheia; `F` de novo sai | — |

---

## 4. Pausa e menus (RF19)

| ID | Pré-condição | Passos | Resultado esperado | Auto |
|---|---|---|---|---|
| PSE-01 | Partida em andamento | Pressionar `P` | Aparece "Pausado", o tempo para e as peças param | ✅ V |
| PSE-02 | Pausado | Pressionar `Esc` | O jogo continua | — |
| PSE-03 | Pausado | Ver a tela | Mostra o tempo restante, os botões Continuar, Reiniciar, Configurações e Encerrar, e os atalhos atuais | — |
| PSE-04 | Pausado com ≥ 1 peça fixada | Clicar em **Reiniciar partida** | Uma partida nova começa do zero (score 0, tempo 2:00); a anterior é salva como `QUIT` | ✅ I |
| PSE-05 | Pausado com ≥ 1 peça fixada | Clicar em **Encerrar partida** | Game Over com "Partida encerrada pelo menu." e score enviado ao servidor | ✅ V/I |
| PSE-06 | Pausado sem nenhuma peça fixada | Clicar em **Encerrar partida** | Game Over com "Partida sem peças fixadas: não foi salva." (nada vai para o servidor) | — |
| PSE-07 | Partida em andamento | Trocar de janela (Alt+Tab) ou de aba | Ao voltar, o jogo está pausado e o tempo não andou | — |
| PSE-08 | Segurando `←` | Alt+Tab e voltar | A peça não continua deslizando sozinha (nenhuma tecla fica "presa") | — |

---

## 5. Configurações

### 5.1 Remapeamento de teclas e DAS/ARR

| ID | Pré-condição | Passos | Resultado esperado | Auto |
|---|---|---|---|---|
| CFG-01 | Tela inicial | Clicar em Configurações → Hard drop → **+ tecla** → pressionar `Q` | `Q` aparece em Hard drop; no jogo, `Q` faz hard drop | ✅ V |
| CFG-02 | `A` está em "Mover para a esquerda" | Atribuir `A` ao Hold | `A` sai de "Mover para a esquerda" e passa a fazer hold | ✅ V |
| CFG-03 | Capturando tecla | Pressionar `Tab` | Aviso "Tab é reservada…" e nada é atribuído | ✅ V |
| CFG-04 | Capturando tecla | Pressionar `Esc` | A captura é cancelada e o painel continua aberto | — |
| CFG-05 | Ação com 1 só tecla | Procurar o "×" | Não aparece; a ação nunca fica sem tecla | ✅ V |
| CFG-06 | Painel aberto | Pressionar `Esc` (sem estar capturando) | O painel fecha e o jogo continua pausado (não despausa) | — |
| CFG-07 | Teclas alteradas | Recarregar a página (F5) | As teclas personalizadas continuam valendo | ✅ V |
| CFG-08 | Teclas alteradas | Clicar em **Restaurar padrão** | Volta tudo ao padrão (inclusive DAS/ARR e o visual) | — |
| CFG-09 | — | Mover DAS para 50 ms e ARR para 0 | Ao segurar `←`, a peça vai quase instantaneamente até a parede | ✅ V |
| CFG-10 | DevTools | Editar `towtrix.settings` com JSON inválido e recarregar | O jogo abre normalmente com as configurações padrão | ✅ V |
| CFG-11 | Navegador em modo privado com armazenamento bloqueado | Alterar uma tecla | Aviso "O navegador bloqueou o armazenamento…"; a mudança vale só na aba | — |

### 5.2 Visual: temas, daltonismo e partículas (RF12, RF13, RF14)

| ID | Pré-condição | Passos | Resultado esperado | Auto |
|---|---|---|---|---|
| VIS-01 | Partida pausada | Escolher o tema **Cyber** e voltar | Tabuleiro, peças, painéis e fonte mudam na hora, sem reiniciar a partida | — |
| VIS-02 | — | Escolher o tema **Minimal** | Fundo claro, peças de cor chapada com cantos arredondados, sem glow | — |
| VIS-03 | — | Trocar de tema e recarregar a página | O tema escolhido continua | ✅ V |
| VIS-04 | — | Ligar **Padrões nas peças** | Cada peça mostra um símbolo: I = listras, O = círculo, T = triângulo, S = /, Z = \\, J = quadrado, L = + (no tabuleiro, na fila e no hold) | ✅ V |
| VIS-05 | Padrões ligados | Ativar no Chrome DevTools → Rendering → *Emulate vision deficiencies* → *Deuteranopia* | Todas as peças continuam distinguíveis pelos símbolos | — |
| VIS-06 | Partículas ligadas | Fazer hard drop | Sai poeira da base da peça | — |
| VIS-07 | Partículas ligadas | Limpar uma linha | Faíscas nas cores dos blocos da linha, que somem em menos de 1 s | ✅ V |
| VIS-08 | — | Desligar **Partículas** | Nenhuma partícula aparece; as que estavam na tela somem | — |

---

## 6. Integração com o servidor (HUD e Histórico)

| ID | Pré-condição | Passos | Resultado esperado | Auto |
|---|---|---|---|---|
| SRV-01 | Backend rodando | Abrir o jogo | RECORDE mostra o maior score do banco (0 se estiver vazio) | ✅ I |
| SRV-02 | Backend rodando | Terminar uma partida | "Score salvo." no Game Over; o HISTÓRICO atualiza (Partidas +1) | ✅ I |
| SRV-03 | Recorde atual = X | Terminar com score > X | "Novo recorde!" e RECORDE = novo score | ✅ I |
| SRV-04 | Recorde atual = X | Terminar com score igual a X | NÃO aparece "Novo recorde!" (empate não conta) | ✅ I |
| SRV-05 | Backend **parado** | Abrir o jogo | RECORDE e HISTÓRICO mostram "servidor offline" com o botão "tentar de novo"; o jogo funciona | — |
| SRV-06 | Backend parado | Terminar uma partida | "Não foi possível salvar: …"; o jogo não trava | — |
| SRV-07 | Backend parado → subir o backend | Clicar em "tentar de novo" | O recorde e o histórico aparecem | — |
| SRV-08 | 3 partidas salvas | Ver o HISTÓRICO | Partidas, Média, Linhas, Melhor PPS e a contagem por motivo batem com o banco | ✅ I |

---

## 7. API REST (backend)

Base: `http://localhost:8080`. No Windows, use `curl.exe` (não o alias `curl` do PowerShell). Corpo válido de referência:

```json
{ "score": 1500, "lines": 12, "maxCombo": 3, "endReason": "TIME_UP",
  "piecesPlaced": 46, "holdsUsed": 4, "durationMs": 120000 }
```

Exemplo:

```powershell
curl.exe -i -X POST http://localhost:8080/api/scores -H "Content-Type: application/json" `
  -d '{\"score\":1500,\"lines\":12,\"maxCombo\":3,\"endReason\":\"TIME_UP\",\"piecesPlaced\":46,\"holdsUsed\":4,\"durationMs\":120000}'
```

### 7.1 Caminho feliz

| ID | Requisição | Resultado esperado | Auto |
|---|---|---|---|
| API-01 | `GET /api/scores/best` com o banco vazio | `200 {"bestScore":0}` | ✅ I |
| API-02 | `POST /api/scores` com o corpo válido | `201`, header `Location: /api/scores/{id}` e corpo com `id`, todos os campos enviados, `createdAt`, `bestScore` e `newBest:true` | ✅ I |
| API-03 | `POST` com score menor que o recorde | `201` com `newBest:false` e `bestScore` = recorde anterior | ✅ I |
| API-04 | `POST` com `endReason` = `BLOCK_OUT`, `LOCK_OUT` ou `QUIT` | `201` | ✅ I |
| API-05 | `GET /api/scores/summary` com o banco vazio | `200` com tudo 0 e `endReasons` com as 4 chaves zeradas | ✅ I |
| API-06 | `GET /api/scores/summary` depois de 3 partidas | `totalMatches`, `bestScore`, `averageScore` (arredondado), `totalLines`, `bestPiecesPerSecond` (2 casas) e `endReasons` corretos | ✅ I |

### 7.2 Validação (todos devem responder `400`, `Content-Type: application/problem+json`, e NÃO gravar nada)

| ID | Corpo alterado | `errors` deve citar | Auto |
|---|---|---|---|
| VAL-01 | `"score": -1` | `score` | ✅ I |
| VAL-02 | `"score": 10000001` | `score` | ✅ I |
| VAL-03 | sem `lines` | `lines` | ✅ I |
| VAL-04 | sem `endReason` | `endReason` | ✅ I |
| VAL-05 | `"endReason": "RAGE_QUIT"` | sem `errors`: o JSON nem chega a ser lido (enum inválido); `detail` com a mensagem padrão do Spring | ✅ I |
| VAL-06 | JSON quebrado, ex.: `{score:` | sem `errors`: JSON ilegível; `detail` com a mensagem padrão do Spring | ✅ I |
| VAL-07 | `"lines": 4, "maxCombo": 4` | `comboConsistentWithLines` | ✅ I |
| VAL-08 | `"lines": 10, "piecesPlaced": 24` | `linesConsistentWithPieces` (10 linhas exigem pelo menos 25 peças) | ✅ I |
| VAL-09 | `"piecesPlaced": 5, "holdsUsed": 7` | `holdsConsistentWithPieces` | ✅ I |
| VAL-10 | `"durationMs": 120001` | `durationMs` | ✅ I |
| VAL-11 | sem `piecesPlaced`/`holdsUsed`/`durationMs` | os campos ausentes | ✅ I |

**Limites que devem ser ACEITOS (`201`):** `lines` 10 com `piecesPlaced` 25 · `holdsUsed` = `piecesPlaced + 1` · `maxCombo` 4 com `lines` 5 · `durationMs` 120000.

### 7.3 CORS (segurança)

| ID | Requisição | Resultado esperado | Auto |
|---|---|---|---|
| COR-01 | `OPTIONS /api/scores` com `Origin: http://localhost:5173` e `Access-Control-Request-Method: POST` | `200` com `Access-Control-Allow-Origin: http://localhost:5173` | ✅ I |
| COR-02 | Mesmo preflight com `Origin: https://site-desconhecido.example` | `403`, sem o header `Access-Control-Allow-Origin` | ✅ I |

### 7.4 Banco de dados (defesa em profundidade)

Execute no `psql` conectado em `towtrix`:

| ID | Comando | Resultado esperado |
|---|---|---|
| DB-01 | `\d score_entry` | Colunas `id, score, lines, created_at, max_combo, end_reason, pieces_placed, holds_used, duration_ms` |
| DB-02 | `SELECT version, success FROM flyway_schema_history ORDER BY installed_rank;` | V1 a V4, todas com `success = t` |
| DB-03 | `INSERT INTO score_entry(score, lines) VALUES (-1, 0);` | Erro de `CHECK` (`score_entry_score_check`) |
| DB-04 | `INSERT INTO score_entry(score, lines, end_reason) VALUES (1, 0, 'X');` | Erro de `CHECK` (`score_entry_end_reason_check`) |
| DB-05 | `INSERT INTO score_entry(score, lines, duration_ms) VALUES (1, 0, 120001);` | Erro de `CHECK` (`score_entry_duration_ms_check`) |

---

## 8. Requisitos não funcionais

| ID | Requisito | Como testar | Resultado esperado |
|---|---|---|---|
| NFR-01 | RNF01 — 60 FPS | DevTools → Performance → gravar 10 s de jogo com partículas | Frames estáveis perto de 16,7 ms, sem *long tasks* recorrentes |
| NFR-02 | RNF01 — lógica independente do FPS | DevTools → Performance → CPU 6× slowdown e jogar | A queda e o timer continuam no mesmo ritmo (só a imagem fica mais travada) |
| NFR-03 | RNF02 — navegadores | Repetir ENG, DRP, PSE e VIS no Chrome, Edge e Firefox | Mesmo comportamento nos três |
| NFR-04 | Acessibilidade — teclado | Navegar pelos menus só com `Tab`/`Enter` | Todos os botões e opções são alcançáveis, com foco visível |
| NFR-05 | Acessibilidade — movimento | Ativar "reduzir movimento" no Windows | O timer vermelho não pulsa |
| NFR-06 | Segurança — segredos | `git log -p -- backend/.env` e procurar a senha no repositório | Nenhuma senha real versionada (o `.env` está no `.gitignore`) |
| NFR-07 | RNF03 — licenças | Conferir `assets/` e fontes | Nenhum recurso de terceiros sem licença CC0 (hoje não há nenhum asset externo) |

---

## 9. Testes automatizados — como executar

```powershell
# Frontend: 129 testes (engine, input, configurações, partículas, temas)
cd frontend
npm test

# Backend: 26 testes de integração (HTTP real + PostgreSQL real, sem mocks)
cd backend
$env:DB_PASSWORD = "sua_senha"
mvn test
```

**Resultado esperado:** `Tests 129 passed` no frontend e `Tests run: 26, Failures: 0, Errors: 0` no backend.

## 10. Pendente (entra quando a sprint for entregue)

| Sprint | Requisitos | O que será testado |
|---|---|---|
| 6 | RF20 | Música e efeitos sonoros, volumes separados, `M` para mudo, áudio só depois do primeiro gesto do usuário |
| 7 | RF15, RF16 | Modo 3D, câmera (inclinação, zoom, presets), troca 2D↔3D sem perder a partida, fallback automático sem WebGL |
| 8 | RF18 | Layout mobile/retrato, swipes, botões na tela, tela cheia no iOS |
| 9 | RNF04 | Deploy na Vercel e no Render, CORS de produção, CI no GitHub Actions |

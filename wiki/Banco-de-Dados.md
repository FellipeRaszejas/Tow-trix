# Banco de Dados

PostgreSQL. O schema é criado e evoluído **só pelo Flyway**; o Hibernate roda com `ddl-auto=validate`, ou seja, apenas confere se as entidades batem com as tabelas e nunca altera nada.

## Tabela `score_entry`

| Coluna | Tipo | Nulo? | Constraint | Desde |
|---|---|---|---|---|
| `id` | `BIGINT IDENTITY` | não | PK | V1 |
| `score` | `BIGINT` | não | `>= 0` | V1 |
| `lines` | `INTEGER` | não | `>= 0` | V1 |
| `created_at` | `TIMESTAMPTZ` | não | default `now()` | V1 |
| `max_combo` | `INTEGER` | não | `>= 0`, default 0 | V2 |
| `end_reason` | `VARCHAR(16)` | sim* | `IN ('TIME_UP','BLOCK_OUT','LOCK_OUT','QUIT')` | V2 (QUIT na V4) |
| `pieces_placed` | `INTEGER` | sim* | `>= 0` | V3 |
| `holds_used` | `INTEGER` | sim* | `>= 0` | V3 |
| `duration_ms` | `INTEGER` | sim* | `BETWEEN 0 AND 120000` | V3 |

\* Nulos só em partidas gravadas **antes** da migração que criou a coluna ("desconhecido"). A API exige todos os campos em partidas novas.

Índice: `idx_score_entry_score (score DESC)`, que acelera o `MAX(score)` do recorde.

## Migrações

| Versão | Arquivo | O que faz |
|---|---|---|
| V1 | `V1__create_score_entry.sql` | Cria a tabela e o índice |
| V2 | `V2__add_combo_and_end_reason.sql` | `max_combo` e `end_reason` |
| V3 | `V3__add_match_stats.sql` | `pieces_placed`, `holds_used`, `duration_ms` |
| V4 | `V4__add_quit_end_reason.sql` | Recria o `CHECK` de `end_reason` incluindo `QUIT` |

**Regra de ouro:** uma migração que já rodou em algum ambiente **nunca é editada**. Para mudar algo, crie uma nova `V{n+1}__descricao.sql`. O Flyway guarda um checksum de cada arquivo e recusa subir se um arquivo antigo mudar.

## Bancos

| Banco | Uso |
|---|---|
| `towtrix` | Desenvolvimento (`mvn spring-boot:run`) |
| `towtrix_test` | Testes de integração (`mvn test`); a tabela é limpa antes de cada teste |

Criação manual (psql como `postgres`):

```sql
CREATE ROLE towtrix WITH LOGIN;
\password towtrix
CREATE DATABASE towtrix OWNER towtrix;
CREATE DATABASE towtrix_test OWNER towtrix;
```

A aplicação usa um usuário próprio (`towtrix`), **não** o superusuário `postgres` (princípio do menor privilégio).

## Consultas úteis

```sql
-- histórico de migrações
SELECT version, description, success FROM flyway_schema_history ORDER BY installed_rank;

-- últimas partidas
SELECT id, score, lines, end_reason, pieces_placed, duration_ms, created_at
FROM score_entry ORDER BY created_at DESC LIMIT 10;

-- PPS por partida
SELECT id, round(pieces_placed * 1000.0 / duration_ms, 2) AS pps
FROM score_entry WHERE duration_ms > 0 ORDER BY pps DESC;
```

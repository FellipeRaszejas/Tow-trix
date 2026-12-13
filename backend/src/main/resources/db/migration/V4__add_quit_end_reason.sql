-- Sprint 4: partidas encerradas ou reiniciadas pelo menu de pausa (end_reason = 'QUIT').
-- O nome da constraint é o padrão gerado pelo PostgreSQL na V2: <tabela>_<coluna>_check.
ALTER TABLE score_entry DROP CONSTRAINT score_entry_end_reason_check;

ALTER TABLE score_entry
    ADD CONSTRAINT score_entry_end_reason_check
    CHECK (end_reason IN ('TIME_UP', 'BLOCK_OUT', 'LOCK_OUT', 'QUIT'));

-- Sprint 2: combo máximo da partida e motivo do fim de jogo.
-- Partidas salvas antes desta migração não tinham combo: ficam com max_combo = 0.
ALTER TABLE score_entry
    ADD COLUMN max_combo INTEGER NOT NULL DEFAULT 0 CHECK (max_combo >= 0);

-- Partidas antigas não registravam o motivo: ficam NULL ("desconhecido").
-- Toda partida nova chega pela API, que exige o campo.
ALTER TABLE score_entry
    ADD COLUMN end_reason VARCHAR(16) CHECK (end_reason IN ('TIME_UP', 'BLOCK_OUT', 'LOCK_OUT'));

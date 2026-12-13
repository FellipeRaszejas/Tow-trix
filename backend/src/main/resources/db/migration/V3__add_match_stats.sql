-- Sprint 3: estatísticas da partida (peças colocadas, holds usados, duração).
-- Partidas anteriores não registravam esses dados: ficam NULL ("desconhecido").
-- Toda partida nova chega pela API, que exige os três campos.
ALTER TABLE score_entry
    ADD COLUMN pieces_placed INTEGER CHECK (pieces_placed >= 0),
    ADD COLUMN holds_used    INTEGER CHECK (holds_used >= 0),
    ADD COLUMN duration_ms   INTEGER CHECK (duration_ms BETWEEN 0 AND 120000);

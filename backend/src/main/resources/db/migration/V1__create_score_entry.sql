-- Partidas finalizadas. O CHECK repete no banco os limites validados na API.
CREATE TABLE score_entry (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    score      BIGINT      NOT NULL CHECK (score >= 0),
    lines      INTEGER     NOT NULL CHECK (lines >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Acelera o MAX(score) do recorde quando a tabela crescer.
CREATE INDEX idx_score_entry_score ON score_entry (score DESC);

package com.towtrix.score;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;

/** Contratos JSON da API de scores (o que entra e o que sai). */
public final class ScoreDtos {

    private ScoreDtos() {
    }

    // Limites de sanidade: barram valores absurdos ou negativos. Não é anti-cheat (decisão da Sprint 1).
    public static final long MAX_SCORE = 10_000_000L;
    public static final int MAX_LINES = 100_000;

    /** Corpo do POST /api/scores. */
    public record ScoreRequest(
            @NotNull @Min(0) @Max(MAX_SCORE) Long score,
            @NotNull @Min(0) @Max(MAX_LINES) Integer lines,
            @NotNull @Min(0) @Max(MAX_LINES) Integer maxCombo,
            @NotNull EndReason endReason) {

        /**
         * Regra cruzada: combo n exige n + 1 limpezas seguidas, ou seja, pelo menos n + 1 linhas.
         * Então maxCombo precisa ser 0 ou menor que lines.
         * Campos nulos são reportados pelo @NotNull; aqui eles não geram um segundo erro.
         */
        @AssertTrue(message = "maxCombo deve ser 0 ou menor que lines")
        public boolean isComboConsistentWithLines() {
            if (maxCombo == null || lines == null) return true;
            return maxCombo == 0 || maxCombo < lines;
        }
    }

    /** Resposta do POST: a partida salva + o recorde já atualizado (evita um segundo GET). */
    public record ScoreResponse(
            long id,
            long score,
            int lines,
            int maxCombo,
            EndReason endReason,
            Instant createdAt,
            long bestScore,
            boolean newBest) {
    }

    /** Resposta do GET /api/scores/best. */
    public record BestScoreResponse(long bestScore) {
    }
}

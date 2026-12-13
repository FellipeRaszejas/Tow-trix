package com.towtrix.score;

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
            @NotNull @Min(0) @Max(MAX_LINES) Integer lines) {
    }

    /** Resposta do POST: a partida salva + o recorde já atualizado (evita um segundo GET). */
    public record ScoreResponse(
            long id, long score, int lines, Instant createdAt, long bestScore, boolean newBest) {
    }

    /** Resposta do GET /api/scores/best. */
    public record BestScoreResponse(long bestScore) {
    }
}

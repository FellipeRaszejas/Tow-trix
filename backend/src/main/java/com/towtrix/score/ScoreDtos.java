package com.towtrix.score;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.Map;

/** Contratos JSON da API de scores (o que entra e o que sai). */
public final class ScoreDtos {

    private ScoreDtos() {
    }

    // Limites de sanidade: barram valores absurdos ou negativos. Não é anti-cheat (decisão da Sprint 1).
    public static final long MAX_SCORE = 10_000_000L;
    public static final int MAX_LINES = 100_000;
    public static final int MAX_PIECES = 100_000;
    /** Duração máxima da partida: tem que bater com TIME_LIMIT_MS do engine (constants.js). */
    public static final int MAX_DURATION_MS = 120_000;
    /** Cada peça tem 4 minos e cada linha consome 10. */
    private static final int MINOS_PER_PIECE = 4;
    private static final int CELLS_PER_LINE = 10;

    /** Corpo do POST /api/scores. */
    public record ScoreRequest(
            @NotNull @Min(0) @Max(MAX_SCORE) Long score,
            @NotNull @Min(0) @Max(MAX_LINES) Integer lines,
            @NotNull @Min(0) @Max(MAX_LINES) Integer maxCombo,
            @NotNull EndReason endReason,
            @NotNull @Min(0) @Max(MAX_PIECES) Integer piecesPlaced,
            @NotNull @Min(0) @Max(MAX_PIECES) Integer holdsUsed,
            @NotNull @Min(0) @Max(MAX_DURATION_MS) Integer durationMs) {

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

        /** Não dá para limpar mais células do que as peças colocadas trouxeram: lines * 10 <= peças * 4. */
        @AssertTrue(message = "lines impossível para a quantidade de piecesPlaced")
        public boolean isLinesConsistentWithPieces() {
            if (lines == null || piecesPlaced == null) return true;
            return (long) lines * CELLS_PER_LINE <= (long) piecesPlaced * MINOS_PER_PIECE;
        }

        /** 1 hold por peça fixada; +1 porque a peça em jogo no fim pode ter usado o hold. */
        @AssertTrue(message = "holdsUsed não pode passar de piecesPlaced + 1")
        public boolean isHoldsConsistentWithPieces() {
            if (holdsUsed == null || piecesPlaced == null) return true;
            return holdsUsed <= piecesPlaced + 1;
        }
    }

    /** Resposta do POST: a partida salva + o recorde já atualizado (evita um segundo GET). */
    public record ScoreResponse(
            long id,
            long score,
            int lines,
            int maxCombo,
            EndReason endReason,
            int piecesPlaced,
            int holdsUsed,
            int durationMs,
            Instant createdAt,
            long bestScore,
            boolean newBest) {
    }

    /**
     * Resposta do GET /api/scores/summary: estatísticas de todas as partidas.
     * endReasons traz sempre todos os motivos (0 quando não houve), para o frontend não tratar ausência.
     */
    public record SummaryResponse(
            long totalMatches,
            long bestScore,
            long averageScore,
            long totalLines,
            double bestPiecesPerSecond,
            Map<EndReason, Long> endReasons) {
    }

    /** Resposta do GET /api/scores/best. */
    public record BestScoreResponse(long bestScore) {
    }
}

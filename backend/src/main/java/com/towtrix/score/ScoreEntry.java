package com.towtrix.score;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/** Uma partida finalizada. Tabela criada pela migração V1 e ampliada pela V2 e pela V3. */
@Entity
@Table(name = "score_entry")
public class ScoreEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private long score;

    @Column(nullable = false)
    private int lines;

    @Column(name = "max_combo", nullable = false)
    private int maxCombo;

    // STRING grava o nome ("TIME_UP"), não a posição no enum: reordenar o enum não corrompe dados.
    @Enumerated(EnumType.STRING)
    @Column(name = "end_reason", length = 16)
    private EndReason endReason;

    // Integer (e não int): partidas anteriores à V3 têm NULL nesses campos.
    @Column(name = "pieces_placed")
    private Integer piecesPlaced;

    @Column(name = "holds_used")
    private Integer holdsUsed;

    @Column(name = "duration_ms")
    private Integer durationMs;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected ScoreEntry() {
        // exigido pelo JPA
    }

    public ScoreEntry(long score, int lines, int maxCombo, EndReason endReason,
                      int piecesPlaced, int holdsUsed, int durationMs) {
        this.score = score;
        this.lines = lines;
        this.maxCombo = maxCombo;
        this.endReason = endReason;
        this.piecesPlaced = piecesPlaced;
        this.holdsUsed = holdsUsed;
        this.durationMs = durationMs;
        this.createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public long getScore() {
        return score;
    }

    public int getLines() {
        return lines;
    }

    public int getMaxCombo() {
        return maxCombo;
    }

    public EndReason getEndReason() {
        return endReason;
    }

    public Integer getPiecesPlaced() {
        return piecesPlaced;
    }

    public Integer getHoldsUsed() {
        return holdsUsed;
    }

    public Integer getDurationMs() {
        return durationMs;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}

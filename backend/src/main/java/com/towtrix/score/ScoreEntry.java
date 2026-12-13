package com.towtrix.score;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/** Uma partida finalizada: score, linhas e quando terminou. Tabela criada pela migração V1. */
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

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected ScoreEntry() {
        // exigido pelo JPA
    }

    public ScoreEntry(long score, int lines) {
        this.score = score;
        this.lines = lines;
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

    public Instant getCreatedAt() {
        return createdAt;
    }
}

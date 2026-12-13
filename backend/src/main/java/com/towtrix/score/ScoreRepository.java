package com.towtrix.score;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ScoreRepository extends JpaRepository<ScoreEntry, Long> {

    /** Maior score já salvo; 0 quando ainda não há partidas. O MAX roda no banco, sem carregar linhas. */
    @Query("select coalesce(max(s.score), 0) from ScoreEntry s")
    long findBestScore();

    // ---------- Sprint 5: agregados do resumo. Todos rodam no banco (uma linha de resultado cada). ----------

    /** Média de score; null quando não há partidas. */
    @Query("select avg(s.score) from ScoreEntry s")
    Double findAverageScore();

    @Query("select coalesce(sum(s.lines), 0L) from ScoreEntry s")
    long findTotalLines();

    /**
     * Maior PPS (peças por segundo). Só partidas com estatísticas (pós-V3) e duração > 0, para não dividir por zero.
     * Number: o tipo exato do resultado da divisão fica a cargo do Hibernate; o service converte para double.
     */
    @Query("select max(s.piecesPlaced * 1000.0 / s.durationMs) from ScoreEntry s"
            + " where s.durationMs > 0 and s.piecesPlaced is not null")
    Number findBestPiecesPerSecond();

    /** Quantidade de partidas por motivo de fim: cada item é [EndReason, Long]. */
    @Query("select s.endReason, count(s) from ScoreEntry s where s.endReason is not null group by s.endReason")
    List<Object[]> countByEndReason();
}

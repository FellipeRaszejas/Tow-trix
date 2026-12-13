package com.towtrix.score;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ScoreRepository extends JpaRepository<ScoreEntry, Long> {

    /** Maior score já salvo; 0 quando ainda não há partidas. O MAX roda no banco, sem carregar linhas. */
    @Query("select coalesce(max(s.score), 0) from ScoreEntry s")
    long findBestScore();
}

package com.towtrix.score;

import com.towtrix.score.ScoreDtos.ScoreRequest;
import com.towtrix.score.ScoreDtos.ScoreResponse;
import com.towtrix.score.ScoreDtos.SummaryResponse;
import java.util.EnumMap;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ScoreService {

    private final ScoreRepository repository;

    public ScoreService(ScoreRepository repository) {
        this.repository = repository;
    }

    /** Salva a partida e informa se ela bateu o recorde anterior. */
    @Transactional
    public ScoreResponse save(ScoreRequest request) {
        long previousBest = repository.findBestScore();
        ScoreEntry saved = repository.save(
                new ScoreEntry(
                        request.score(),
                        request.lines(),
                        request.maxCombo(),
                        request.endReason(),
                        request.piecesPlaced(),
                        request.holdsUsed(),
                        request.durationMs()));
        boolean newBest = saved.getScore() > previousBest;
        return new ScoreResponse(
                saved.getId(),
                saved.getScore(),
                saved.getLines(),
                saved.getMaxCombo(),
                saved.getEndReason(),
                saved.getPiecesPlaced(),
                saved.getHoldsUsed(),
                saved.getDurationMs(),
                saved.getCreatedAt(),
                Math.max(previousBest, saved.getScore()),
                newBest);
    }

    /** Estatísticas agregadas de todas as partidas (Sprint 5). */
    @Transactional(readOnly = true)
    public SummaryResponse summary() {
        Map<EndReason, Long> endReasons = new EnumMap<>(EndReason.class);
        for (EndReason reason : EndReason.values()) endReasons.put(reason, 0L);
        for (Object[] row : repository.countByEndReason()) {
            endReasons.put((EndReason) row[0], ((Number) row[1]).longValue());
        }

        Double average = repository.findAverageScore();
        Number bestPps = repository.findBestPiecesPerSecond();
        return new SummaryResponse(
                repository.count(),
                repository.findBestScore(),
                average == null ? 0 : Math.round(average),
                repository.findTotalLines(),
                bestPps == null ? 0 : Math.round(bestPps.doubleValue() * 100) / 100.0, // 2 casas decimais
                endReasons);
    }

    @Transactional(readOnly = true)
    public long bestScore() {
        return repository.findBestScore();
    }
}

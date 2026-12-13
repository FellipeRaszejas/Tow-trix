package com.towtrix.score;

import com.towtrix.score.ScoreDtos.ScoreRequest;
import com.towtrix.score.ScoreDtos.ScoreResponse;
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

    @Transactional(readOnly = true)
    public long bestScore() {
        return repository.findBestScore();
    }
}

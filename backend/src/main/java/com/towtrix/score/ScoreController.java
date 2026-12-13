package com.towtrix.score;

import com.towtrix.score.ScoreDtos.BestScoreResponse;
import com.towtrix.score.ScoreDtos.ScoreRequest;
import com.towtrix.score.ScoreDtos.ScoreResponse;
import com.towtrix.score.ScoreDtos.SummaryResponse;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/scores")
public class ScoreController {

    private final ScoreService service;

    public ScoreController(ScoreService service) {
        this.service = service;
    }

    /** Registra uma partida finalizada. 201 Created; 400 com ProblemDetail se o corpo for inválido. */
    @PostMapping
    public ResponseEntity<ScoreResponse> create(@Valid @RequestBody ScoreRequest request) {
        ScoreResponse response = service.save(request);
        return ResponseEntity.created(URI.create("/api/scores/" + response.id())).body(response);
    }

    /** Maior score já registrado (0 quando não há partidas). */
    @GetMapping("/best")
    public BestScoreResponse best() {
        return new BestScoreResponse(service.bestScore());
    }

    /** Estatísticas de todas as partidas: total, média, linhas, melhor PPS e motivos de fim. */
    @GetMapping("/summary")
    public SummaryResponse summary() {
        return service.summary();
    }
}

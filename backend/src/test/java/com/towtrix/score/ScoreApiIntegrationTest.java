package com.towtrix.score;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.json.JsonParser;
import org.springframework.boot.json.JsonParserFactory;
import org.springframework.boot.test.context.SpringBootTest;

/**
 * Teste de integração de ponta a ponta: servidor HTTP real (porta aleatória) + PostgreSQL real.
 * Nenhum mock: a requisição passa por controller, validação, service, JPA, Flyway e banco.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ScoreApiIntegrationTest {

    private static final String ALLOWED_ORIGIN = "http://localhost:5173";

    private final HttpClient http = HttpClient.newHttpClient();
    private final JsonParser json = JsonParserFactory.getJsonParser();

    @Value("${local.server.port}")
    private int port;

    @Autowired
    private ScoreRepository repository;

    @BeforeEach
    void cleanDatabase() {
        repository.deleteAll();
    }

    @Test
    void bestScoreIsZeroWhenThereAreNoMatches() throws Exception {
        HttpResponse<String> response = get("/api/scores/best");

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(body(response)).containsEntry("bestScore", 0L);
    }

    @Test
    void savesScoreAndReportsNewBest() throws Exception {
        HttpResponse<String> response = post("/api/scores", scoreJson(1500, 12, 3, "TIME_UP"));

        assertThat(response.statusCode()).isEqualTo(201);
        Map<String, Object> created = body(response);
        assertThat(created)
                .containsEntry("score", 1500L)
                .containsEntry("lines", 12L)
                .containsEntry("maxCombo", 3L)
                .containsEntry("endReason", "TIME_UP")
                .containsEntry("bestScore", 1500L)
                .containsEntry("newBest", true)
                .containsKeys("id", "createdAt");
        assertThat(response.headers().firstValue("Location"))
                .hasValue("/api/scores/" + created.get("id"));
        assertThat(repository.count()).isEqualTo(1);
    }

    @Test
    void lowerScoreDoesNotReplaceBest() throws Exception {
        post("/api/scores", scoreJson(3000, 20, 0, "TIME_UP"));

        Map<String, Object> second = body(post("/api/scores", scoreJson(800, 5, 0, "BLOCK_OUT")));

        assertThat(second).containsEntry("newBest", false).containsEntry("bestScore", 3000L);
        assertThat(body(get("/api/scores/best"))).containsEntry("bestScore", 3000L);
    }

    @Test
    void tieWithBestIsNotNewBest() throws Exception {
        post("/api/scores", scoreJson(500, 4, 0, "TIME_UP"));

        assertThat(body(post("/api/scores", scoreJson(500, 4, 0, "TIME_UP")))).containsEntry("newBest", false);
    }

    @Test
    void rejectsNegativeScoreWithProblemDetail() throws Exception {
        HttpResponse<String> response = post("/api/scores", scoreJson(-1, 0, 0, "TIME_UP"));

        assertBadRequest(response);
        assertThat(body(response)).containsEntry("status", 400L).containsKey("errors");
        assertThat(response.body()).contains("\"score\"");
    }

    @Test
    void rejectsScoreAboveLimit() throws Exception {
        assertBadRequest(post("/api/scores", scoreJson(10_000_001, 0, 0, "TIME_UP")));
    }

    @Test
    void rejectsMissingField() throws Exception {
        assertBadRequest(post("/api/scores", "{\"score\": 100}"));
    }

    @Test
    void rejectsMissingEndReason() throws Exception {
        assertBadRequest(post("/api/scores", "{\"score\": 100, \"lines\": 1, \"maxCombo\": 0}"));
    }

    @Test
    void rejectsUnknownEndReason() throws Exception {
        assertBadRequest(post("/api/scores", scoreJson(100, 1, 0, "RAGE_QUIT")));
    }

    @Test
    void rejectsComboImpossibleForLineCount() throws Exception {
        // combo 4 exige pelo menos 5 linhas
        HttpResponse<String> response = post("/api/scores", scoreJson(900, 4, 4, "TIME_UP"));

        assertBadRequest(response);
        // o ProblemDetail informa o campo e o motivo (ApiExceptionHandler)
        assertThat(response.body())
                .contains("comboConsistentWithLines")
                .contains("maxCombo deve ser 0 ou menor que lines");
    }

    @Test
    void acceptsHighestPossibleCombo() throws Exception {
        assertThat(post("/api/scores", scoreJson(900, 5, 4, "LOCK_OUT")).statusCode()).isEqualTo(201);
    }

    // ---------- Sprint 3: estatísticas da partida ----------

    @Test
    void savesMatchStats() throws Exception {
        Map<String, Object> created = body(post("/api/scores", scoreJson(2000, 10, 1, "TIME_UP", 40, 3, 120_000)));

        assertThat(created)
                .containsEntry("piecesPlaced", 40L)
                .containsEntry("holdsUsed", 3L)
                .containsEntry("durationMs", 120_000L);
    }

    @Test
    void acceptsMinimumPiecesForLines() throws Exception {
        // 10 linhas = 100 células = 25 peças (4 minos cada)
        assertThat(post("/api/scores", scoreJson(1000, 10, 0, "TIME_UP", 25, 0, 90_000)).statusCode())
                .isEqualTo(201);
    }

    @Test
    void rejectsMoreLinesThanPiecesAllow() throws Exception {
        HttpResponse<String> response = post("/api/scores", scoreJson(1000, 10, 0, "TIME_UP", 24, 0, 90_000));

        assertBadRequest(response);
        assertThat(response.body()).contains("linesConsistentWithPieces");
    }

    @Test
    void acceptsHoldOnLastActivePiece() throws Exception {
        assertThat(post("/api/scores", scoreJson(0, 0, 0, "BLOCK_OUT", 5, 6, 30_000)).statusCode())
                .isEqualTo(201);
    }

    @Test
    void rejectsMoreHoldsThanPieces() throws Exception {
        HttpResponse<String> response = post("/api/scores", scoreJson(0, 0, 0, "BLOCK_OUT", 5, 7, 30_000));

        assertBadRequest(response);
        assertThat(response.body()).contains("holdsConsistentWithPieces");
    }

    @Test
    void rejectsDurationLongerThanMatch() throws Exception {
        assertBadRequest(post("/api/scores", scoreJson(100, 1, 0, "TIME_UP", 10, 0, 120_001)));
    }

    // ---------- Sprint 4: partida encerrada pelo menu ----------

    @Test
    void savesQuitMatch() throws Exception {
        HttpResponse<String> response = post("/api/scores", scoreJson(420, 2, 0, "QUIT", 9, 1, 35_500));

        assertThat(response.statusCode()).isEqualTo(201);
        assertThat(body(response)).containsEntry("endReason", "QUIT").containsEntry("durationMs", 35_500L);
    }

    @Test
    void quitMatchCanSetNewBest() throws Exception {
        post("/api/scores", scoreJson(100, 1, 0, "TIME_UP"));

        assertThat(body(post("/api/scores", scoreJson(900, 4, 0, "QUIT")))).containsEntry("newBest", true);
    }

    // ---------- Sprint 5: resumo agregado ----------

    @Test
    void summaryOfEmptyDatabaseIsAllZeros() throws Exception {
        HttpResponse<String> response = get("/api/scores/summary");

        assertThat(response.statusCode()).isEqualTo(200);
        Map<String, Object> summary = body(response);
        assertThat(number(summary, "totalMatches")).isZero();
        assertThat(number(summary, "bestScore")).isZero();
        assertThat(number(summary, "averageScore")).isZero();
        assertThat(number(summary, "totalLines")).isZero();
        assertThat(((Number) summary.get("bestPiecesPerSecond")).doubleValue()).isZero();
        // todos os motivos aparecem, mesmo sem partidas
        assertThat(nested(summary, "endReasons")).containsOnlyKeys("TIME_UP", "BLOCK_OUT", "LOCK_OUT", "QUIT");
    }

    @Test
    void summaryAggregatesAllMatches() throws Exception {
        post("/api/scores", scoreJson(300, 4, 0, "TIME_UP", 20, 0, 60_000)); // 0,33 PPS
        post("/api/scores", scoreJson(900, 6, 2, "QUIT", 30, 2, 10_000)); // 3,00 PPS
        post("/api/scores", scoreJson(0, 0, 0, "BLOCK_OUT", 5, 0, 20_000)); // 0,25 PPS

        Map<String, Object> summary = body(get("/api/scores/summary"));

        assertThat(number(summary, "totalMatches")).isEqualTo(3);
        assertThat(number(summary, "bestScore")).isEqualTo(900);
        assertThat(number(summary, "averageScore")).isEqualTo(400); // (300 + 900 + 0) / 3
        assertThat(number(summary, "totalLines")).isEqualTo(10);
        assertThat(((Number) summary.get("bestPiecesPerSecond")).doubleValue()).isEqualTo(3.0);
        Map<String, Object> reasons = nested(summary, "endReasons");
        assertThat(number(reasons, "TIME_UP")).isEqualTo(1);
        assertThat(number(reasons, "QUIT")).isEqualTo(1);
        assertThat(number(reasons, "BLOCK_OUT")).isEqualTo(1);
        assertThat(number(reasons, "LOCK_OUT")).isZero();
    }

    @Test
    void summaryRoundsAverageAndPps() throws Exception {
        post("/api/scores", scoreJson(100, 1, 0, "TIME_UP", 10, 0, 3_000)); // 3,333... PPS
        post("/api/scores", scoreJson(201, 1, 0, "TIME_UP", 10, 0, 60_000));

        Map<String, Object> summary = body(get("/api/scores/summary"));

        assertThat(number(summary, "averageScore")).isEqualTo(151); // 150,5 arredonda para 151
        assertThat(((Number) summary.get("bestPiecesPerSecond")).doubleValue()).isEqualTo(3.33);
    }

    @Test
    void rejectsMissingStats() throws Exception {
        assertBadRequest(post("/api/scores",
                "{\"score\": 100, \"lines\": 1, \"maxCombo\": 0, \"endReason\": \"TIME_UP\"}"));
    }

    @Test
    void rejectsMalformedJson() throws Exception {
        assertBadRequest(post("/api/scores", "{score:"));
    }

    @Test
    void corsAllowsConfiguredFrontendOrigin() throws Exception {
        HttpResponse<String> response = preflight(ALLOWED_ORIGIN);

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("Access-Control-Allow-Origin")).hasValue(ALLOWED_ORIGIN);
    }

    @Test
    void corsBlocksUnknownOrigin() throws Exception {
        HttpResponse<String> response = preflight("https://site-desconhecido.example");

        assertThat(response.statusCode()).isEqualTo(403);
        assertThat(response.headers().firstValue("Access-Control-Allow-Origin")).isEmpty();
    }

    // ---------- helpers ----------

    private void assertBadRequest(HttpResponse<String> response) {
        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.headers().firstValue("Content-Type")).hasValueSatisfying(
                type -> assertThat(type).startsWith("application/problem+json"));
        assertThat(repository.count()).isZero();
    }

    /** Partida válida: as estatísticas são geradas coerentes com as linhas (10 linhas exigem 25 peças). */
    private static String scoreJson(long score, int lines, int maxCombo, String endReason) {
        return scoreJson(score, lines, maxCombo, endReason, lines * 3 + 10, 0, 60_000);
    }

    private static String scoreJson(long score, int lines, int maxCombo, String endReason,
                                    int piecesPlaced, int holdsUsed, int durationMs) {
        return """
                {"score": %d, "lines": %d, "maxCombo": %d, "endReason": "%s",
                 "piecesPlaced": %d, "holdsUsed": %d, "durationMs": %d}
                """.formatted(score, lines, maxCombo, endReason, piecesPlaced, holdsUsed, durationMs);
    }

    // Normaliza inteiros para Long: o parser pode devolver Integer ou Long conforme o tamanho do valor.
    // Decimais (Double) ficam como estão.
    private Map<String, Object> body(HttpResponse<String> response) {
        Map<String, Object> normalized = new java.util.LinkedHashMap<>();
        json.parseMap(response.body()).forEach((key, value) ->
                normalized.put(key, value instanceof Integer number ? (Object) number.longValue() : value));
        return normalized;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> nested(Map<String, Object> map, String key) {
        return (Map<String, Object>) map.get(key);
    }

    private static long number(Map<String, Object> map, String key) {
        return ((Number) map.get(key)).longValue();
    }

    private URI uri(String path) {
        return URI.create("http://localhost:" + port + path);
    }

    private HttpResponse<String> get(String path) throws IOException, InterruptedException {
        return http.send(HttpRequest.newBuilder(uri(path)).GET().build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> post(String path, String jsonBody) throws IOException, InterruptedException {
        HttpRequest request = HttpRequest.newBuilder(uri(path))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                .build();
        return http.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> preflight(String origin) throws IOException, InterruptedException {
        HttpRequest request = HttpRequest.newBuilder(uri("/api/scores"))
                .method("OPTIONS", HttpRequest.BodyPublishers.noBody())
                .header("Origin", origin)
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "Content-Type")
                .build();
        return http.send(request, HttpResponse.BodyHandlers.ofString());
    }
}

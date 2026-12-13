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
        HttpResponse<String> response = post("/api/scores", "{\"score\": 1500, \"lines\": 12}");

        assertThat(response.statusCode()).isEqualTo(201);
        Map<String, Object> created = body(response);
        assertThat(created)
                .containsEntry("score", 1500L)
                .containsEntry("lines", 12L)
                .containsEntry("bestScore", 1500L)
                .containsEntry("newBest", true)
                .containsKeys("id", "createdAt");
        assertThat(response.headers().firstValue("Location"))
                .hasValue("/api/scores/" + created.get("id"));
        assertThat(repository.count()).isEqualTo(1);
    }

    @Test
    void lowerScoreDoesNotReplaceBest() throws Exception {
        post("/api/scores", "{\"score\": 3000, \"lines\": 20}");

        Map<String, Object> second = body(post("/api/scores", "{\"score\": 800, \"lines\": 5}"));

        assertThat(second).containsEntry("newBest", false).containsEntry("bestScore", 3000L);
        assertThat(body(get("/api/scores/best"))).containsEntry("bestScore", 3000L);
    }

    @Test
    void tieWithBestIsNotNewBest() throws Exception {
        post("/api/scores", "{\"score\": 500, \"lines\": 4}");

        assertThat(body(post("/api/scores", "{\"score\": 500, \"lines\": 4}"))).containsEntry("newBest", false);
    }

    @Test
    void rejectsNegativeScoreWithProblemDetail() throws Exception {
        assertBadRequest(post("/api/scores", "{\"score\": -1, \"lines\": 0}"));
    }

    @Test
    void rejectsScoreAboveLimit() throws Exception {
        assertBadRequest(post("/api/scores", "{\"score\": 10000001, \"lines\": 0}"));
    }

    @Test
    void rejectsMissingField() throws Exception {
        assertBadRequest(post("/api/scores", "{\"score\": 100}"));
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

    // Normaliza números para Long: o parser pode devolver Integer ou Long conforme o tamanho do valor.
    private Map<String, Object> body(HttpResponse<String> response) {
        Map<String, Object> normalized = new java.util.LinkedHashMap<>();
        json.parseMap(response.body()).forEach((key, value) ->
                normalized.put(key, value instanceof Number number ? (Object) number.longValue() : value));
        return normalized;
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

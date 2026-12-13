package com.towtrix.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Origens (domínios do frontend) que podem chamar a API.
 * Vem de app.cors.allowed-origins, que lê a variável de ambiente CORS_ALLOWED_ORIGINS.
 */
@ConfigurationProperties(prefix = "app.cors")
public record CorsProperties(List<String> allowedOrigins) {

    public CorsProperties {
        allowedOrigins = allowedOrigins == null ? List.of() : List.copyOf(allowedOrigins);
    }
}

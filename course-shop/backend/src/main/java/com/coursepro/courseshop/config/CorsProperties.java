package com.coursepro.courseshop.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Data
@ConfigurationProperties(prefix = "app.cors")
public class CorsProperties {

    /**
     * Comma-separated origins.
     */
    private String allowedOrigins = "http://localhost:5173";
}

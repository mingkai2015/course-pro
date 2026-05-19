package com.coursepro.courseshop.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Data
@ConfigurationProperties(prefix = "app.docs")
public class DocsProperties {

    /**
     * Base directory for uploaded documents (e.g. /app/docs).
     */
    private String basePath = "/app/docs";
}

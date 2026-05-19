package com.coursepro.courseshop.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Data
@ConfigurationProperties(prefix = "app.helper")
public class HelperProperties {

    /**
     * Base URL of the course-helper service.
     */
    private String baseUrl = "http://localhost:8000";

    /**
     * Pre-configured internal admin JWT for authenticating internal calls.
     * If empty, HelperClient will generate a temporary token via JwtTokenProvider.
     */
    private String internalToken = "";
}

package com.coursepro.courseshop.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.Arrays;
import java.util.List;

@ConfigurationProperties(prefix = "app.admin")
@Getter
@Setter
public class AdminProperties {

    /**
     * Comma-separated emails that receive ROLE_ADMIN on each application startup (for bootstrap).
     */
    private String grantAdminEmails = "";

    public List<String> grantAdminEmailList() {
        return Arrays.stream(grantAdminEmails.split(","))
                .map(String::trim)
                .map(String::toLowerCase)
                .filter(s -> !s.isEmpty())
                .toList();
    }
}

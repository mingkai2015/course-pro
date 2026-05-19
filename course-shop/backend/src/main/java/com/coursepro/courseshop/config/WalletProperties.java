package com.coursepro.courseshop.config;

import jakarta.validation.constraints.Pattern;
import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Data
@ConfigurationProperties(prefix = "app.wallet")
public class WalletProperties {

    /**
     * ISO 4217 uppercase for app domain (e.g. CAD).
     */
    @Pattern(regexp = "[A-Z]{3}")
    private String currency = "CAD";
}

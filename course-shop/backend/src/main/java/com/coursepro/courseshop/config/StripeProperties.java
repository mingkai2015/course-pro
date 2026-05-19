package com.coursepro.courseshop.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Data
@ConfigurationProperties(prefix = "stripe")
public class StripeProperties {

    private String secretKey = "";

    private String webhookSecret = "";

    private String currency = "cad";
}

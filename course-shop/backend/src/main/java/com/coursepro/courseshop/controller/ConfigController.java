package com.coursepro.courseshop.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/config")
public class ConfigController {

    @Value("${app.features.personal-tools-enabled:true}")
    private boolean personalToolsEnabled;

    @GetMapping("/feature-flags")
    public Map<String, Object> featureFlags() {
        return Map.of(
            "personal_tools_enabled", personalToolsEnabled
        );
    }
}

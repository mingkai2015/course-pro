package com.coursepro.courseshop.controller;

import com.coursepro.courseshop.dto.auth.AuthResponse;
import com.coursepro.courseshop.dto.auth.LoginRequest;
import com.coursepro.courseshop.dto.auth.RefreshRequest;
import com.coursepro.courseshop.dto.auth.RegisterRequest;
import com.coursepro.courseshop.security.JwtTokenProvider;
import com.coursepro.courseshop.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Base64;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final JwtTokenProvider jwtTokenProvider;

    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/refresh")
    public AuthResponse refresh(@Valid @RequestBody RefreshRequest request) {
        return authService.refreshAccessToken(request.refreshToken());
    }

    @GetMapping("/jwks")
    public Map<String, Object> jwks() {
        String publicKeyPem = jwtTokenProvider.getPublicKeyPem();
        byte[] keyBytes = Base64.getDecoder().decode(
            publicKeyPem
                .replace("-----BEGIN PUBLIC KEY-----", "")
                .replace("-----END PUBLIC KEY-----", "")
                .replaceAll("\\s", "")
        );

        return Map.of(
            "keys", java.util.List.of(
                Map.of(
                    "kty", "RSA",
                    "use", "sig",
                    "alg", "RS256",
                    "n", Base64.getUrlEncoder().withoutPadding().encodeToString(keyBytes),
                    "e", "AQAB"
                )
            )
        );
    }
}

package com.coursepro.courseshop.dto.auth;

public record AuthResponse(String accessToken, long expiresInSeconds, String role, String refreshToken) {
}

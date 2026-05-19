package com.coursepro.courseshop.security;

import com.coursepro.courseshop.config.JwksProperties;
import com.coursepro.courseshop.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.security.interfaces.RSAPrivateKey;
import java.time.Instant;
import java.util.Date;

@Component
public class JwtTokenProvider {

    private final JwksProperties jwksProperties;
    private Key signingKey;

    public JwtTokenProvider(JwksProperties jwksProperties) {
        this.jwksProperties = jwksProperties;
    }

    @PostConstruct
    void initKey() {
        RSAPrivateKey privateKey = jwksProperties.getPrivateKey();
        this.signingKey = privateKey;
    }

    public String createToken(User user) {
        Instant now = Instant.now();
        Instant exp = now.plusSeconds(ttlSeconds());
        return Jwts.builder()
                .subject(String.valueOf(user.getId()))
                .claim("email", user.getEmail())
                .claim("role", user.getRole().name())
                .issuedAt(Date.from(now))
                .expiration(Date.from(exp))
                .signWith(signingKey)
                .compact();
    }

    public Claims parseClaims(String token) throws ExpiredJwtException, JwtException {
        return Jwts.parser()
                .verifyWith(jwksProperties.getPublicKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public long ttlSeconds() {
        return 30 * 60L;
    }

    public String getPublicKeyPem() {
        return jwksProperties.getPublicKeyPem();
    }
}

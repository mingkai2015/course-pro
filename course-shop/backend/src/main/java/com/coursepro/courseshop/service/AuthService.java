package com.coursepro.courseshop.service;

import com.coursepro.courseshop.config.WalletProperties;
import com.coursepro.courseshop.dto.auth.AuthResponse;
import com.coursepro.courseshop.dto.auth.LoginRequest;
import com.coursepro.courseshop.dto.auth.RegisterRequest;
import com.coursepro.courseshop.entity.RefreshToken;
import com.coursepro.courseshop.entity.User;
import com.coursepro.courseshop.entity.WalletAccount;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.enums.UserRole;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.repository.RefreshTokenRepository;
import com.coursepro.courseshop.repository.UserRepository;
import com.coursepro.courseshop.repository.WalletAccountRepository;
import com.coursepro.courseshop.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final long REFRESH_TOKEN_TTL_DAYS = 7;

    private final UserRepository userRepository;
    private final WalletAccountRepository walletAccountRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final WalletProperties walletProperties;
    private final AuthenticationManager authenticationManager;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessException(ErrorCode.USER_ALREADY_EXISTS);
        }
        Instant now = Instant.now();
        User user = User.builder()
                .email(email)
                .passwordHash(passwordEncoder.encode(request.password()))
                .createdAt(now)
                .updatedAt(now)
                .role(UserRole.USER)
                .build();
        user = userRepository.save(user);
        WalletAccount wallet = WalletAccount.builder()
                .user(user)
                .currency(walletProperties.getCurrency())
                .balanceMinor(0L)
                .version(0L)
                .createdAt(now)
                .updatedAt(now)
                .build();
        walletAccountRepository.save(wallet);
        String refreshToken = createAndPersistRefreshToken(user);
        return new AuthResponse(jwtTokenProvider.createToken(user), jwtTokenProvider.ttlSeconds(), user.getRole().name(), refreshToken);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        try {
            authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, request.password()));
        } catch (BadCredentialsException e) {
            throw new BusinessException(ErrorCode.AUTH_INVALID_CREDENTIALS);
        }
        User user = userRepository.findByEmailIgnoreCase(email).orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
        String refreshToken = createAndPersistRefreshToken(user);
        return new AuthResponse(jwtTokenProvider.createToken(user), jwtTokenProvider.ttlSeconds(), user.getRole().name(), refreshToken);
    }

    @Transactional
    public AuthResponse refreshAccessToken(String rawToken) {
        RefreshToken stored = refreshTokenRepository.findByToken(rawToken)
                .orElseThrow(() -> new BusinessException(ErrorCode.AUTH_TOKEN_INVALID));
        if (stored.getExpiresAt().isBefore(OffsetDateTime.now(ZoneOffset.UTC))) {
            throw new BusinessException(ErrorCode.AUTH_TOKEN_EXPIRED);
        }
        User user = stored.getUser();
        return new AuthResponse(jwtTokenProvider.createToken(user), jwtTokenProvider.ttlSeconds(), user.getRole().name(), rawToken);
    }

    private String createAndPersistRefreshToken(User user) {
        String tokenValue = UUID.randomUUID().toString();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        RefreshToken refreshToken = RefreshToken.builder()
                .user(user)
                .token(tokenValue)
                .expiresAt(now.plusDays(REFRESH_TOKEN_TTL_DAYS))
                .createdAt(now)
                .build();
        refreshTokenRepository.save(refreshToken);
        return tokenValue;
    }
}

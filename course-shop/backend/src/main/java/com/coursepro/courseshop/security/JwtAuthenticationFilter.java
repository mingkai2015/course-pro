package com.coursepro.courseshop.security;

import com.coursepro.courseshop.dto.ApiErrorResponse;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.enums.UserRole;
import com.coursepro.courseshop.exception.BusinessException;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtTokenProvider jwtTokenProvider;
    private final ObjectMapper objectMapper;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            chain.doFilter(request, response);
            return;
        }
        String token = header.substring(7).trim();
        try {
            var claims = jwtTokenProvider.parseClaims(token);
            long userId = Long.parseLong(claims.getSubject());
            String email = claims.get("email", String.class);
            String roleRaw = claims.get("role", String.class);
            UserRole role = UserRole.USER;
            if (roleRaw != null) {
                try {
                    role = UserRole.valueOf(roleRaw.trim().toUpperCase());
                } catch (IllegalArgumentException ignored) {
                    // unknown role → fallback USER
                }
            }
            var principal = new CourseShopJwtPrincipal(userId, email == null ? "" : email, role);
            var auth = new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
            auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
            SecurityContextHolder.getContext().setAuthentication(auth);
            chain.doFilter(request, response);
        } catch (ExpiredJwtException e) {
            writeBusiness(response, new BusinessException(ErrorCode.AUTH_TOKEN_EXPIRED));
        } catch (JwtException | IllegalArgumentException e) {
            writeBusiness(response, new BusinessException(ErrorCode.AUTH_TOKEN_INVALID));
        }
    }

    private void writeBusiness(HttpServletResponse response, BusinessException ex) throws IOException {
        response.setStatus(ex.getErrorCode().getHttpStatus().value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        var body = ApiErrorResponse.of(ex.getErrorCode().getCode(), ex.getMessage(),
                ex.getDetails().isEmpty() ? null : ex.getDetails());
        objectMapper.writeValue(response.getOutputStream(), body);
    }
}

package com.coursepro.courseshop.exception;

import com.coursepro.courseshop.dto.ApiErrorResponse;
import com.coursepro.courseshop.enums.ErrorCode;
import jakarta.validation.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiErrorResponse> handleBusiness(BusinessException ex) {
        var ec = ex.getErrorCode();
        var body = ApiErrorResponse.of(ec.getCode(), ex.getMessage(), ex.getDetails().isEmpty() ? null : ex.getDetails());
        return ResponseEntity.status(ec.getHttpStatus()).body(body);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, Object> fields = ex.getBindingResult().getFieldErrors().stream()
                .collect(Collectors.toMap(FieldError::getField, fe -> fe.getDefaultMessage() == null ? "" : fe.getDefaultMessage(), (a, b) -> a));
        return ResponseEntity.badRequest().body(ApiErrorResponse.of(ErrorCode.VALIDATION_ERROR.getCode(),
                ErrorCode.VALIDATION_ERROR.getDefaultMessage(), Map.of("fields", fields)));
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleConstraint(ConstraintViolationException ex) {
        return ResponseEntity.badRequest().body(ApiErrorResponse.of(ErrorCode.VALIDATION_ERROR.getCode(),
                ErrorCode.VALIDATION_ERROR.getDefaultMessage(), Map.of("message", ex.getMessage())));
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ApiErrorResponse> handleBadCredentials(BadCredentialsException ex) {
        return ResponseEntity.status(ErrorCode.AUTH_INVALID_CREDENTIALS.getHttpStatus())
                .body(ApiErrorResponse.of(ErrorCode.AUTH_INVALID_CREDENTIALS.getCode(), ErrorCode.AUTH_INVALID_CREDENTIALS.getDefaultMessage()));
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiErrorResponse> handleAuth(AuthenticationException ex) {
        return ResponseEntity.status(ErrorCode.AUTH_TOKEN_INVALID.getHttpStatus())
                .body(ApiErrorResponse.of(ErrorCode.AUTH_TOKEN_INVALID.getCode(), ErrorCode.AUTH_TOKEN_INVALID.getDefaultMessage()));
    }

    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    public ResponseEntity<ApiErrorResponse> handleOptLock(ObjectOptimisticLockingFailureException ex) {
        return ResponseEntity.status(ErrorCode.WALLET_CONCURRENCY_CONFLICT.getHttpStatus())
                .body(ApiErrorResponse.of(ErrorCode.WALLET_CONCURRENCY_CONFLICT.getCode(),
                        ErrorCode.WALLET_CONCURRENCY_CONFLICT.getDefaultMessage()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleIntegrity(DataIntegrityViolationException ex) {
        if (ex.getMessage() != null && ex.getMessage().contains("ux_enrollment")) {
            return ResponseEntity.status(ErrorCode.ENROLLMENT_ALREADY_EXISTS.getHttpStatus())
                    .body(ApiErrorResponse.of(ErrorCode.ENROLLMENT_ALREADY_EXISTS.getCode(),
                            ErrorCode.ENROLLMENT_ALREADY_EXISTS.getDefaultMessage()));
        }
        return ResponseEntity.badRequest().body(ApiErrorResponse.of(ErrorCode.VALIDATION_ERROR.getCode(), "Data constraint violation",
                Map.of("message", ex.getMostSpecificCause().getMessage())));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleAny(Exception ex) {
        Map<String, Object> d = new HashMap<>();
        d.put("type", ex.getClass().getSimpleName());
        if (ex.getMessage() != null) {
            d.put("cause", ex.getMessage());
        }
        return ResponseEntity.internalServerError()
                .body(ApiErrorResponse.of(ErrorCode.INTERNAL_ERROR.getCode(), ErrorCode.INTERNAL_ERROR.getDefaultMessage(), d));
    }
}

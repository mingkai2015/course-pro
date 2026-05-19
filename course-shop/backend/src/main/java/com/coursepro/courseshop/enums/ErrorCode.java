package com.coursepro.courseshop.enums;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public enum ErrorCode {

    AUTH_INVALID_CREDENTIALS("AUTH_INVALID_CREDENTIALS", HttpStatus.UNAUTHORIZED, "Email or password is incorrect."),
    AUTH_TOKEN_MISSING("AUTH_TOKEN_MISSING", HttpStatus.UNAUTHORIZED, "Authorization header is missing."),
    AUTH_TOKEN_INVALID("AUTH_TOKEN_INVALID", HttpStatus.UNAUTHORIZED, "Token is invalid."),
    AUTH_TOKEN_EXPIRED("AUTH_TOKEN_EXPIRED", HttpStatus.UNAUTHORIZED, "Token has expired."),
    USER_ALREADY_EXISTS("USER_ALREADY_EXISTS", HttpStatus.CONFLICT, "Email is already registered."),
    USER_NOT_FOUND("USER_NOT_FOUND", HttpStatus.NOT_FOUND, "User not found."),
    WALLET_NOT_FOUND("WALLET_NOT_FOUND", HttpStatus.NOT_FOUND, "Wallet not found."),
    WALLET_INSUFFICIENT_BALANCE("WALLET_INSUFFICIENT_BALANCE", HttpStatus.PAYMENT_REQUIRED,
            "Wallet balance is insufficient for this purchase."),
    WALLET_CONCURRENCY_CONFLICT("WALLET_CONCURRENCY_CONFLICT", HttpStatus.CONFLICT,
            "Wallet was updated concurrently. Please retry."),
    RECHARGE_ORDER_NOT_FOUND("RECHARGE_ORDER_NOT_FOUND", HttpStatus.NOT_FOUND, "Recharge order not found."),
    RECHARGE_ORDER_INVALID_STATE("RECHARGE_ORDER_INVALID_STATE", HttpStatus.CONFLICT, "Invalid recharge order state."),
    STRIPE_WEBHOOK_SIGNATURE_INVALID("STRIPE_WEBHOOK_SIGNATURE_INVALID", HttpStatus.BAD_REQUEST, "Webhook signature verification failed."),
    STRIPE_PAYMENT_FAILED("STRIPE_PAYMENT_FAILED", HttpStatus.PAYMENT_REQUIRED, "Payment was declined."),
    STRIPE_API_ERROR("STRIPE_API_ERROR", HttpStatus.BAD_GATEWAY, "Stripe API error."),
    COURSE_NOT_FOUND("COURSE_NOT_FOUND", HttpStatus.NOT_FOUND, "Course not found."),
    COHORT_NOT_FOUND("COHORT_NOT_FOUND", HttpStatus.NOT_FOUND, "Cohort not found."),
    COHORT_SOLD_OUT("COHORT_SOLD_OUT", HttpStatus.CONFLICT, "Selected cohort is full."),
    COHORT_REQUIRED("COHORT_REQUIRED", HttpStatus.BAD_REQUEST, "Live product requires cohort selection."),
    ORDER_DUPLICATE_REQUEST("ORDER_DUPLICATE_REQUEST", HttpStatus.CONFLICT, "Duplicate order request."),
    ENROLLMENT_ALREADY_EXISTS("ENROLLMENT_ALREADY_EXISTS", HttpStatus.CONFLICT, "Enrollment already exists for this cohort."),
    VALIDATION_ERROR("VALIDATION_ERROR", HttpStatus.BAD_REQUEST, "Validation failed."),
    RESOURCE_IN_USE("RESOURCE_IN_USE", HttpStatus.CONFLICT, "Resource is still referenced and cannot be removed."),
    FORBIDDEN("FORBIDDEN", HttpStatus.FORBIDDEN, "Access denied."),
    NOT_FOUND("NOT_FOUND", HttpStatus.NOT_FOUND, "Resource not found."),
    INTERNAL_ERROR("INTERNAL_ERROR", HttpStatus.INTERNAL_SERVER_ERROR, "Internal server error.");

    private final String code;
    private final HttpStatus httpStatus;
    private final String defaultMessage;

    ErrorCode(String code, HttpStatus httpStatus, String defaultMessage) {
        this.code = code;
        this.httpStatus = httpStatus;
        this.defaultMessage = defaultMessage;
    }
}

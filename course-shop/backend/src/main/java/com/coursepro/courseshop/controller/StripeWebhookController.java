package com.coursepro.courseshop.controller;

import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.service.StripeWebhookService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class StripeWebhookController {

    private final StripeWebhookService stripeWebhookService;

    @PostMapping(value = "/api/payments/webhook/stripe", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> stripeWebhook(@RequestBody String payload,
                                               @RequestHeader(value = "Stripe-Signature", required = false) String signature) {
        if (!StringUtils.hasText(signature)) {
            throw new BusinessException(ErrorCode.STRIPE_WEBHOOK_SIGNATURE_INVALID);
        }
        stripeWebhookService.handle(payload, signature);
        return ResponseEntity.ok().build();
    }
}

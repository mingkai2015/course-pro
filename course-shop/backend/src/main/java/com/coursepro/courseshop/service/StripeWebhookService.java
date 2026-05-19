package com.coursepro.courseshop.service;

import com.coursepro.courseshop.config.StripeProperties;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.repository.StripeWebhookEventRepository;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.exception.StripeException;
import com.stripe.model.Event;
import com.stripe.model.EventDataObjectDeserializer;
import com.stripe.model.StripeObject;
import com.stripe.model.checkout.Session;
import com.stripe.net.Webhook;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class StripeWebhookService {

    private final StripeProperties stripeProperties;
    private final StripeWebhookEventRepository stripeWebhookEventRepository;
    private final WalletService walletService;

    // No @Transactional here — event-ID recording happens atomically inside
    // completeRechargeFromStripe(). This avoids the UnexpectedRollbackException
    // that would occur when a DataIntegrityViolationException (duplicate event ID)
    // marks the outer transaction as rollback-only.
    public void handle(String payload, String stripeSignatureHeader) {
        if (!StringUtils.hasText(stripeProperties.getWebhookSecret())) {
            throw new BusinessException(ErrorCode.STRIPE_WEBHOOK_SIGNATURE_INVALID, "Stripe webhook secret is not configured.");
        }
        Event event;
        try {
            event = Webhook.constructEvent(payload, stripeSignatureHeader, stripeProperties.getWebhookSecret());
        } catch (SignatureVerificationException e) {
            throw new BusinessException(ErrorCode.STRIPE_WEBHOOK_SIGNATURE_INVALID);
        }

        // Optimistic early-exit: authoritative check is inside the wallet transaction
        if (stripeWebhookEventRepository.existsByEventId(event.getId())) {
            return;
        }

        if ("checkout.session.completed".equals(event.getType())) {
            deserializeSession(event).ifPresentOrElse(
                    session -> walletService.completeRechargeFromStripe(session, event.getId()),
                    () -> log.warn("Stripe event {} missing Session payload", event.getId())
            );
        }
    }

    /**
     * Deserialise the Session from the event.
     *
     * Uses {@code deserializeUnsafe()} as a fallback when the Stripe API version
     * in the incoming event is newer than the SDK's pinned version — otherwise
     * {@code getObject()} returns {@link Optional#empty()} and the wallet is
     * never credited.
     */
    private Optional<Session> deserializeSession(Event event) {
        EventDataObjectDeserializer deserializer = event.getDataObjectDeserializer();

        // Safe path: exact version match
        Optional<StripeObject> safe = deserializer.getObject();
        if (safe.isPresent()) {
            return safe.filter(o -> o instanceof Session).map(o -> (Session) o);
        }

        // Fallback: deserialise using the current SDK schema even if API versions differ
        try {
            StripeObject obj = deserializer.deserializeUnsafe();
            if (obj instanceof Session session) {
                log.debug("Stripe event {} deserialized via unsafe path (API version mismatch)", event.getId());
                return Optional.of(session);
            }
        } catch (StripeException e) {
            log.error("Failed to deserialize Stripe Session for event {}: {}", event.getId(), e.getMessage());
        }
        return Optional.empty();
    }
}

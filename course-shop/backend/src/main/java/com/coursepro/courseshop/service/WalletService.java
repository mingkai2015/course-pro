package com.coursepro.courseshop.service;

import com.coursepro.courseshop.config.StripeProperties;
import com.coursepro.courseshop.config.WalletProperties;
import com.coursepro.courseshop.dto.wallet.LedgerSummaryDto;
import com.coursepro.courseshop.dto.wallet.StartRechargeRequest;
import com.coursepro.courseshop.dto.wallet.StartRechargeResponse;
import com.coursepro.courseshop.dto.wallet.WalletSummaryResponse;
import com.coursepro.courseshop.entity.RechargeOrder;
import com.coursepro.courseshop.entity.StripeWebhookEvent;
import com.coursepro.courseshop.entity.User;
import com.coursepro.courseshop.entity.WalletAccount;
import com.coursepro.courseshop.entity.WalletLedgerEntry;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.enums.LedgerEntryType;
import com.coursepro.courseshop.enums.RechargeOrderStatus;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.repository.RechargeOrderRepository;
import com.coursepro.courseshop.repository.StripeWebhookEventRepository;
import com.coursepro.courseshop.repository.UserRepository;
import com.coursepro.courseshop.repository.WalletAccountRepository;
import com.coursepro.courseshop.repository.WalletLedgerEntryRepository;
import com.stripe.exception.StripeException;
import com.stripe.model.Customer;
import com.stripe.model.checkout.Session;
import com.stripe.net.RequestOptions;
import com.stripe.param.CustomerCreateParams;
import com.stripe.param.checkout.SessionCreateParams;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class WalletService {

    private final UserRepository userRepository;
    private final WalletAccountRepository walletAccountRepository;
    private final WalletLedgerEntryRepository walletLedgerEntryRepository;
    private final RechargeOrderRepository rechargeOrderRepository;
    private final StripeWebhookEventRepository stripeWebhookEventRepository;
    private final WalletProperties walletProperties;
    private final StripeProperties stripeProperties;

    @Value("${FRONTEND_URL:http://localhost:5173}")
    private String frontendUrl;

    @Transactional(readOnly = true)
    public WalletSummaryResponse walletSummary(long userId) {
        WalletAccount wallet = walletAccountRepository.findByUser_Id(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.WALLET_NOT_FOUND));
        var recent = walletLedgerEntryRepository.findTop10ByWalletAccountIdOrderByCreatedAtDesc(wallet.getId()).stream()
                .map(e -> new LedgerSummaryDto(
                        e.getEntryType().name(),
                        e.getAmountMinor(),
                        e.getReferenceType(),
                        e.getReferenceId(),
                        e.getCreatedAt().toString()
                ))
                .toList();
        return new WalletSummaryResponse(wallet.getCurrency(), wallet.getBalanceMinor(), recent);
    }

    @Transactional
    public StartRechargeResponse startRecharge(long userId, StartRechargeRequest request) {
        if (!StringUtils.hasText(stripeProperties.getSecretKey())) {
            throw new BusinessException(ErrorCode.STRIPE_API_ERROR, Map.of("message", "Stripe secret key is not configured."));
        }

        User user = userRepository.findById(userId).orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));

        Instant now = Instant.now();
        RechargeOrder order = rechargeOrderRepository.save(RechargeOrder.builder()
                .user(user)
                .amountMinor(request.amountMinor())
                .currency(walletProperties.getCurrency())
                .status(RechargeOrderStatus.PENDING)
                .createdAt(now)
                .updatedAt(now)
                .build());

        ensureStripeCustomer(user);

        SessionCreateParams.LineItem.PriceData.ProductData productData =
                SessionCreateParams.LineItem.PriceData.ProductData.builder()
                        .setName("Wallet top-up")
                        .build();

        SessionCreateParams.LineItem.PriceData priceData = SessionCreateParams.LineItem.PriceData.builder()
                .setCurrency(stripeProperties.getCurrency())
                .setUnitAmount(request.amountMinor())
                .setProductData(productData)
                .build();

        SessionCreateParams params = SessionCreateParams.builder()
                .setMode(SessionCreateParams.Mode.PAYMENT)
                .setCustomer(user.getStripeCustomerId())
                .setSuccessUrl(frontendUrl.replaceAll("/+$", "") + "/wallet?recharge=ok&session_id={CHECKOUT_SESSION_ID}")
                .setCancelUrl(frontendUrl.replaceAll("/+$", "") + "/wallet?recharge=cancel")
                .addLineItem(SessionCreateParams.LineItem.builder()
                        .setQuantity(1L)
                        .setPriceData(priceData)
                        .build())
                .putMetadata("rechargeOrderId", String.valueOf(order.getId()))
                .build();

        try {
            // Idempotency-Key = "recharge-{orderId}": on timeout retry, Stripe returns the same Session — no duplicate charge
            RequestOptions requestOptions = RequestOptions.builder()
                    .setIdempotencyKey("recharge-" + order.getId())
                    .build();
            Session session = Session.create(params, requestOptions);
            order.setStripeCheckoutSessionId(session.getId());
            order.setUpdatedAt(Instant.now());
            rechargeOrderRepository.save(order);
            return new StartRechargeResponse(order.getId(), session.getUrl());
        } catch (StripeException e) {
            throw new BusinessException(ErrorCode.STRIPE_API_ERROR, Map.of("stripeMessage", String.valueOf(e.getMessage())));
        }
    }

    private void ensureStripeCustomer(User user) {
        if (StringUtils.hasText(user.getStripeCustomerId())) {
            return;
        }
        try {
            Customer customer = Customer.create(
                    CustomerCreateParams.builder().setEmail(user.getEmail()).build()
            );
            user.setStripeCustomerId(customer.getId());
            userRepository.save(user);
        } catch (StripeException e) {
            throw new BusinessException(ErrorCode.STRIPE_API_ERROR, Map.of("stripeMessage", String.valueOf(e.getMessage())));
        }
    }

    /**
     * Credit the wallet after a Stripe checkout.session.completed webhook.
     *
     * The Stripe event ID is recorded inside this transaction so that:
     * - idempotency is guaranteed (duplicate webhooks are silently ignored), and
     * - the event record and the wallet credit are committed atomically (no
     *   half-credited state if anything fails mid-method).
     */
    @Transactional
    public void completeRechargeFromStripe(Session session, String stripeEventId) {
        // Authoritative idempotency check inside the transaction
        if (stripeWebhookEventRepository.existsByEventId(stripeEventId)) {
            return;
        }

        var orderOpt = rechargeOrderRepository.findByStripeCheckoutSessionId(session.getId());
        if (orderOpt.isEmpty()) {
            log.warn("No recharge order found for Stripe session {}", session.getId());
            recordStripeEvent(stripeEventId); // prevent future retries
            return;
        }
        RechargeOrder order = orderOpt.get();
        if (order.getStatus() == RechargeOrderStatus.PAID) {
            recordStripeEvent(stripeEventId);
            return;
        }

        Long paid = session.getAmountTotal();
        if (paid == null || !paid.equals(order.getAmountMinor())) {
            log.error("Amount mismatch for Stripe session {}: expected {} got {}", session.getId(), order.getAmountMinor(), paid);
            recordStripeEvent(stripeEventId);
            return;
        }

        String meta = session.getMetadata() != null ? session.getMetadata().get("rechargeOrderId") : null;
        if (meta == null || !meta.equals(String.valueOf(order.getId()))) {
            log.error("Metadata mismatch for Stripe session {}", session.getId());
            recordStripeEvent(stripeEventId);
            return;
        }

        User user = order.getUser();
        // SELECT FOR UPDATE — same as PurchaseService to avoid wrong balance under concurrent top-up and spend
        WalletAccount wallet = walletAccountRepository.findByUserIdForUpdate(user.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.WALLET_NOT_FOUND));

        Instant now = Instant.now();
        long newBalance = wallet.getBalanceMinor() + order.getAmountMinor();
        wallet.setBalanceMinor(newBalance);
        wallet.setUpdatedAt(now);
        walletAccountRepository.save(wallet);

        order.setStatus(RechargeOrderStatus.PAID);
        order.setStripePaymentIntentId(session.getPaymentIntent());
        order.setUpdatedAt(now);
        rechargeOrderRepository.save(order);

        walletLedgerEntryRepository.save(WalletLedgerEntry.builder()
                .walletAccount(wallet)
                .entryType(LedgerEntryType.RECHARGE)
                .amountMinor(order.getAmountMinor())
                .balanceAfterMinor(newBalance)
                .referenceType("recharge_order")
                .referenceId(order.getId())
                .createdAt(now)
                .build());

        // Record the Stripe event inside the same transaction — atomically with wallet credit
        recordStripeEvent(stripeEventId);

        log.info("Wallet credited {} {} for user {} via recharge order {}",
                order.getAmountMinor(), order.getCurrency(), user.getId(), order.getId());
    }

    private void recordStripeEvent(String eventId) {
        stripeWebhookEventRepository.save(StripeWebhookEvent.builder()
                .eventId(eventId)
                .processedAt(Instant.now())
                .build());
    }
}

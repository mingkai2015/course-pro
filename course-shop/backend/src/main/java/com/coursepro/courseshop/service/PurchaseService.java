package com.coursepro.courseshop.service;

import com.coursepro.courseshop.dto.purchase.OrderLineRequest;
import com.coursepro.courseshop.dto.purchase.OrderLineResponse;
import com.coursepro.courseshop.dto.purchase.PricedLineDto;
import com.coursepro.courseshop.dto.purchase.PurchaseOrderRequest;
import com.coursepro.courseshop.dto.purchase.PurchaseOrderResponse;
import com.coursepro.courseshop.dto.purchase.PurchasePreviewRequest;
import com.coursepro.courseshop.dto.purchase.PurchasePreviewResponse;
import com.coursepro.courseshop.entity.Cohort;
import com.coursepro.courseshop.entity.CourseProduct;
import com.coursepro.courseshop.entity.Enrollment;
import com.coursepro.courseshop.entity.OrderLine;
import com.coursepro.courseshop.entity.PaymentRecord;
import com.coursepro.courseshop.entity.PurchaseOrder;
import com.coursepro.courseshop.entity.User;
import com.coursepro.courseshop.entity.WalletAccount;
import com.coursepro.courseshop.entity.WalletLedgerEntry;
import com.coursepro.courseshop.enums.EnrollmentStatus;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.enums.LedgerEntryType;
import com.coursepro.courseshop.enums.PurchaseOrderStatus;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.repository.CohortRepository;
import com.coursepro.courseshop.repository.CourseProductRepository;
import com.coursepro.courseshop.repository.EnrollmentRepository;
import com.coursepro.courseshop.repository.PaymentRecordRepository;
import com.coursepro.courseshop.repository.PurchaseOrderRepository;
import com.coursepro.courseshop.repository.UserRepository;
import com.coursepro.courseshop.repository.WalletAccountRepository;
import com.coursepro.courseshop.repository.WalletLedgerEntryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PurchaseService {

    private final PurchaseOrderRepository purchaseOrderRepository;
    private final CourseProductRepository courseProductRepository;
    private final CohortRepository cohortRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final WalletAccountRepository walletAccountRepository;
    private final WalletLedgerEntryRepository walletLedgerEntryRepository;
    private final PaymentRecordRepository paymentRecordRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public PurchasePreviewResponse preview(long userId, PurchasePreviewRequest request) {
        List<PricedInternal> priced = resolveAndValidate(userId, request.lines());
        String currency = priced.get(0).product().getCurrency();
        List<PricedLineDto> dtos = priced.stream()
                .map(p -> new PricedLineDto(p.product().getId(), p.cohort() != null ? p.cohort().getId() : null, p.qty(), p.unit(), p.lineTotal()))
                .toList();
        long total = priced.stream().mapToLong(PricedInternal::lineTotal).sum();
        return new PurchasePreviewResponse(currency, total, dtos);
    }

    @Transactional
    public PurchaseOrderResponse placeOrder(long userId, PurchaseOrderRequest request) {
        return purchaseOrderRepository.findByRequestId(request.requestId())
                .map(this::toResponse)
                .orElseGet(() -> placeNewOrder(userId, request));
    }

    @Transactional(readOnly = true)
    public List<PurchaseOrderResponse> listMyOrders(long userId) {
        return purchaseOrderRepository.findAllByUserIdOrderByCreatedAtDesc(userId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public PurchaseOrderResponse getMyOrder(long userId, long orderId) {
        PurchaseOrder order = purchaseOrderRepository.findByIdAndUserId(orderId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        return toResponse(order);
    }

    private PurchaseOrderResponse placeNewOrder(long userId, PurchaseOrderRequest request) {
        User user = userRepository.findById(userId).orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
        // SELECT FOR UPDATE — row lock prevents concurrent spend past balance after duplicate balance checks
        WalletAccount wallet = walletAccountRepository.findByUserIdForUpdate(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.WALLET_NOT_FOUND));

        List<PricedInternal> priced = resolveAndValidate(userId, request.lines());
        long total = priced.stream().mapToLong(PricedInternal::lineTotal).sum();

        if (wallet.getBalanceMinor() < total) {
            throw new BusinessException(ErrorCode.WALLET_INSUFFICIENT_BALANCE, Map.of(
                    "required", total,
                    "available", wallet.getBalanceMinor(),
                    "currency", wallet.getCurrency()
            ));
        }

        for (PricedInternal p : priced) {
            if (p.cohort() != null) {
                int updated = cohortRepository.incrementSoldIfCapacity(p.cohort().getId(), p.qty());
                if (updated == 0) {
                    throw new BusinessException(ErrorCode.COHORT_SOLD_OUT);
                }
            }
        }

        Instant now = Instant.now();
        PurchaseOrder order = PurchaseOrder.builder()
                .user(user)
                .requestId(request.requestId())
                .status(PurchaseOrderStatus.PAID)
                .totalMinor(total)
                .currency(wallet.getCurrency())
                .createdAt(now)
                .build();

        for (PricedInternal p : priced) {
            OrderLine line = OrderLine.builder()
                    .purchaseOrder(order)
                    .courseProduct(p.product())
                    .cohort(p.cohort())
                    .quantity(p.qty())
                    .unitPriceMinor(p.unit())
                    .lineTotalMinor(p.lineTotal())
                    .build();
            order.getLines().add(line);
        }

        purchaseOrderRepository.saveAndFlush(order);

        long newBalance = wallet.getBalanceMinor() - total;
        wallet.setBalanceMinor(newBalance);
        wallet.setUpdatedAt(now);
        walletAccountRepository.save(wallet);

        walletLedgerEntryRepository.save(WalletLedgerEntry.builder()
                .walletAccount(wallet)
                .entryType(LedgerEntryType.PURCHASE_DEBIT)
                .amountMinor(-total)
                .balanceAfterMinor(newBalance)
                .referenceType("purchase_order")
                .referenceId(order.getId())
                .createdAt(now)
                .build());

        paymentRecordRepository.save(PaymentRecord.builder()
                .purchaseOrder(order)
                .method("WALLET")
                .amountMinor(total)
                .status("COMPLETED")
                .createdAt(now)
                .build());

        for (OrderLine line : order.getLines()) {
            enrollmentRepository.save(Enrollment.builder()
                    .user(user)
                    .purchaseOrder(order)
                    .orderLine(line)
                    .courseProduct(line.getCourseProduct())
                    .cohort(line.getCohort())
                    .status(EnrollmentStatus.ACTIVE)
                    .createdAt(now)
                    .build());
        }

        return toResponse(order);
    }

    private List<PricedInternal> resolveAndValidate(long userId, List<OrderLineRequest> lines) {
        if (lines == null || lines.isEmpty()) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, Map.of("lines", "At least one line is required"));
        }
        Set<String> seen = new HashSet<>();
        for (OrderLineRequest line : lines) {
            String key = line.productId() + ":" + (line.cohortId() == null ? "null" : line.cohortId());
            if (!seen.add(key)) {
                throw new BusinessException(ErrorCode.VALIDATION_ERROR, Map.of("lines", "Duplicate product/cohort in request"));
            }
        }

        List<Long> productIds = lines.stream().map(OrderLineRequest::productId).distinct().toList();
        List<CourseProduct> loaded = productIds.isEmpty() ? List.of() : courseProductRepository.findActiveByIdsFetch(productIds);
        Map<Long, CourseProduct> byId = loaded.stream().collect(Collectors.toMap(CourseProduct::getId, Function.identity()));
        for (Long pid : productIds) {
            if (!byId.containsKey(pid)) {
                throw new BusinessException(ErrorCode.COURSE_NOT_FOUND);
            }
        }

        List<PricedInternal> out = new ArrayList<>();
        for (OrderLineRequest line : lines) {
            CourseProduct product = byId.get(line.productId());
            Cohort cohort = null;
            if (product.isRequiresLiveCohort()) {
                if (line.cohortId() == null) {
                    throw new BusinessException(ErrorCode.COHORT_REQUIRED);
                }
                cohort = cohortRepository.findByIdAndProductId(line.cohortId(), product.getId())
                        .orElseThrow(() -> new BusinessException(ErrorCode.COHORT_NOT_FOUND));
                if (cohort.getSeatSold() + line.quantity() > cohort.getSeatTotal()) {
                    throw new BusinessException(ErrorCode.COHORT_SOLD_OUT);
                }
                if (enrollmentRepository.existsLiveActive(userId, product.getId(), line.cohortId(), EnrollmentStatus.ACTIVE)) {
                    throw new BusinessException(ErrorCode.ENROLLMENT_ALREADY_EXISTS);
                }
            } else {
                if (line.cohortId() != null) {
                    throw new BusinessException(ErrorCode.VALIDATION_ERROR, Map.of("cohortId", "Must be null for this product"));
                }
                if (enrollmentRepository.existsRecordedActive(userId, product.getId(), EnrollmentStatus.ACTIVE)) {
                    throw new BusinessException(ErrorCode.ENROLLMENT_ALREADY_EXISTS);
                }
            }
            long unit = product.getPriceMinor();
            long lineTotal = unit * line.quantity();
            out.add(new PricedInternal(product, cohort, line.quantity(), unit, lineTotal));
        }
        return out;
    }

    private PurchaseOrderResponse toResponse(PurchaseOrder o) {
        List<OrderLineResponse> lines = o.getLines().stream()
                .map(l -> new OrderLineResponse(
                        l.getId(),
                        l.getCourseProduct().getId(),
                        l.getCohort() != null ? l.getCohort().getId() : null,
                        l.getQuantity(),
                        l.getUnitPriceMinor(),
                        l.getLineTotalMinor()
                ))
                .toList();
        return new PurchaseOrderResponse(
                o.getId(),
                o.getRequestId().toString(),
                o.getStatus().name(),
                o.getCurrency(),
                o.getTotalMinor(),
                o.getCreatedAt().toString(),
                lines
        );
    }

    private record PricedInternal(CourseProduct product, Cohort cohort, int qty, long unit, long lineTotal) {
    }
}

package com.coursepro.courseshop.service;

import com.coursepro.courseshop.dto.assistant.AssistantEnrollmentView;
import com.coursepro.courseshop.dto.assistant.AssistantOrderView;
import com.coursepro.courseshop.dto.assistant.AssistantUserProfileView;
import com.coursepro.courseshop.dto.assistant.AssistantUserSnapshotView;
import com.coursepro.courseshop.dto.assistant.AssistantWalletView;
import com.coursepro.courseshop.entity.Enrollment;
import com.coursepro.courseshop.entity.PurchaseOrder;
import com.coursepro.courseshop.entity.User;
import com.coursepro.courseshop.entity.WalletAccount;
import com.coursepro.courseshop.entity.WalletLedgerEntry;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.repository.EnrollmentRepository;
import com.coursepro.courseshop.repository.PurchaseOrderRepository;
import com.coursepro.courseshop.repository.UserRepository;
import com.coursepro.courseshop.repository.WalletAccountRepository;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.repository.WalletLedgerEntryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AssistantService {

    private final UserRepository userRepository;
    private final WalletAccountRepository walletAccountRepository;
    private final WalletLedgerEntryRepository walletLedgerEntryRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final EnrollmentRepository enrollmentRepository;

    @Transactional(readOnly = true)
    public AssistantWalletView walletSummary(long userId) {
        WalletAccount wallet = walletAccountRepository.findByUser_Id(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.WALLET_NOT_FOUND));

        List<WalletLedgerEntry> recentEntries = walletLedgerEntryRepository
                .findTop10ByWalletAccountIdOrderByCreatedAtDesc(wallet.getId());

        List<AssistantWalletView.LedgerEntryView> ledgerViews = recentEntries.stream()
                .map(e -> new AssistantWalletView.LedgerEntryView(
                        e.getEntryType().name(),
                        e.getAmountMinor(),
                        e.getCreatedAt().toString()
                ))
                .toList();

        return new AssistantWalletView(wallet.getCurrency(), wallet.getBalanceMinor(), ledgerViews);
    }

    @Transactional(readOnly = true)
    public List<AssistantOrderView> listMyOrders(long userId) {
        List<PurchaseOrder> orders = purchaseOrderRepository.findAllByUserIdOrderByCreatedAtDesc(userId);
        return orders.stream().map(this::toAssistantOrderView).toList();
    }

    @Transactional(readOnly = true)
    public AssistantOrderView getMyOrder(long userId, long orderId) {
        PurchaseOrder order = purchaseOrderRepository.findByIdAndUserId(orderId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        return toAssistantOrderView(order);
    }

    @Transactional(readOnly = true)
    public List<AssistantEnrollmentView> listEnrollments(long userId) {
        List<Enrollment> enrollments = enrollmentRepository.findAllByUserIdOrderByCreatedAtDesc(userId);
        return enrollments.stream().map(this::toAssistantEnrollmentView).toList();
    }

    /**
     * Aggregates profile + wallet (up to 100 ledger rows) + all orders + enrollments.
     * If no wallet exists, balance is 0 and ledger is empty.
     */
    @Transactional(readOnly = true)
    public AssistantUserSnapshotView userSnapshot(long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));

        AssistantUserProfileView profile = new AssistantUserProfileView(
                user.getId(),
                user.getEmail(),
                user.getRole().name(),
                user.getCreatedAt().toString(),
                user.getUpdatedAt().toString(),
                user.getStripeCustomerId() != null ? user.getStripeCustomerId() : ""
        );

        AssistantWalletView wallet = walletAccountRepository.findByUser_Id(userId)
                .map(this::toAssistantWalletExtended)
                .orElseGet(() -> new AssistantWalletView("CAD", 0L, List.of()));

        List<AssistantOrderView> orders = listMyOrders(userId);
        List<AssistantEnrollmentView> enrollments = listEnrollments(userId);

        return new AssistantUserSnapshotView(profile, wallet, orders, enrollments);
    }

    private AssistantWalletView toAssistantWalletExtended(WalletAccount wallet) {
        List<WalletLedgerEntry> recentEntries = walletLedgerEntryRepository
                .findTop100ByWalletAccountIdOrderByCreatedAtDesc(wallet.getId());

        List<AssistantWalletView.LedgerEntryView> ledgerViews = recentEntries.stream()
                .map(e -> new AssistantWalletView.LedgerEntryView(
                        e.getEntryType().name(),
                        e.getAmountMinor(),
                        e.getCreatedAt().toString()
                ))
                .toList();

        return new AssistantWalletView(wallet.getCurrency(), wallet.getBalanceMinor(), ledgerViews);
    }

    private AssistantOrderView toAssistantOrderView(PurchaseOrder o) {
        List<AssistantOrderView.OrderLineView> lines = o.getLines().stream()
                .map(l -> new AssistantOrderView.OrderLineView(
                        l.getCourseProduct().getId(),
                        l.getCourseProduct().getTitle(),
                        l.getQuantity(),
                        l.getLineTotalMinor()
                ))
                .toList();
        return new AssistantOrderView(
                o.getId(),
                o.getStatus().name(),
                o.getCurrency(),
                o.getTotalMinor(),
                o.getCreatedAt().toString(),
                lines
        );
    }

    private AssistantEnrollmentView toAssistantEnrollmentView(Enrollment e) {
        return new AssistantEnrollmentView(
                e.getId(),
                e.getCourseProduct().getId(),
                e.getCourseProduct().getTitle(),
                e.getCourseProduct().getCourse() != null ? e.getCourseProduct().getCourse().getTitle() : "",
                e.getCohort() != null ? e.getCohort().getId() : null,
                e.getCohort() != null ? e.getCohort().getName() : null,
                e.getStatus().name(),
                e.getCreatedAt().toString()
        );
    }
}

package com.coursepro.courseshop.service;

import com.coursepro.courseshop.dto.admin.AdminRoleUpdateRequest;
import com.coursepro.courseshop.dto.admin.AdminUserDetailResponse;
import com.coursepro.courseshop.dto.admin.AdminUserListItem;
import com.coursepro.courseshop.dto.admin.AdminWalletAdjustRequest;
import com.coursepro.courseshop.dto.wallet.LedgerSummaryDto;
import com.coursepro.courseshop.dto.wallet.WalletSummaryResponse;
import com.coursepro.courseshop.entity.User;
import com.coursepro.courseshop.entity.WalletAccount;
import com.coursepro.courseshop.entity.WalletLedgerEntry;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.enums.LedgerEntryType;
import com.coursepro.courseshop.enums.UserRole;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.repository.UserRepository;
import com.coursepro.courseshop.repository.WalletAccountRepository;
import com.coursepro.courseshop.repository.WalletLedgerEntryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AdminUserService {

    private final UserRepository userRepository;
    private final WalletAccountRepository walletAccountRepository;
    private final WalletLedgerEntryRepository walletLedgerEntryRepository;

    @Transactional(readOnly = true)
    public Page<AdminUserListItem> listUsers(int page, int size, String email) {
        PageRequest pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<User> users;
        if (StringUtils.hasText(email)) {
            users = userRepository.findByEmailContainingIgnoreCase(email, pageable);
        } else {
            users = userRepository.findAll(pageable);
        }
        return users.map(u -> {
            Optional<WalletAccount> wallet = walletAccountRepository.findByUser_Id(u.getId());
            Long balance = wallet.map(WalletAccount::getBalanceMinor).orElse(null);
            return new AdminUserListItem(
                    u.getId(),
                    u.getEmail(),
                    u.getRole().name(),
                    u.getCreatedAt(),
                    balance
            );
        });
    }

    @Transactional(readOnly = true)
    public AdminUserDetailResponse getUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
        WalletSummaryResponse walletSummary = buildWalletSummary(id);
        return new AdminUserDetailResponse(
                user.getId(),
                user.getEmail(),
                user.getRole().name(),
                user.getCreatedAt(),
                walletSummary
        );
    }

    @Transactional
    public AdminUserDetailResponse updateRole(Long id, AdminRoleUpdateRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
        UserRole newRole;
        try {
            newRole = UserRole.valueOf(request.role());
        } catch (IllegalArgumentException e) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR, "Invalid role value");
        }
        user.setRole(newRole);
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
        WalletSummaryResponse walletSummary = buildWalletSummary(id);
        return new AdminUserDetailResponse(
                user.getId(),
                user.getEmail(),
                user.getRole().name(),
                user.getCreatedAt(),
                walletSummary
        );
    }

    @Transactional
    public void adjustWallet(Long userId, AdminWalletAdjustRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
        WalletAccount wallet = walletAccountRepository.findByUser_Id(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.WALLET_NOT_FOUND));

        Instant now = Instant.now();
        long newBalance = wallet.getBalanceMinor() + request.amountMinor();
        wallet.setBalanceMinor(newBalance);
        wallet.setUpdatedAt(now);
        walletAccountRepository.save(wallet);

        walletLedgerEntryRepository.save(WalletLedgerEntry.builder()
                .walletAccount(wallet)
                .entryType(LedgerEntryType.ADJUSTMENT)
                .amountMinor(request.amountMinor())
                .balanceAfterMinor(newBalance)
                .referenceType("admin_adjustment")
                .referenceId(null)
                .createdAt(now)
                .build());
    }

    private WalletSummaryResponse buildWalletSummary(long userId) {
        Optional<WalletAccount> walletOpt = walletAccountRepository.findByUser_Id(userId);
        if (walletOpt.isEmpty()) {
            return null;
        }
        WalletAccount wallet = walletOpt.get();
        List<LedgerSummaryDto> recent = walletLedgerEntryRepository
                .findTop10ByWalletAccountIdOrderByCreatedAtDesc(wallet.getId())
                .stream()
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
}

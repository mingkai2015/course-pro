package com.coursepro.courseshop.scheduler;

import com.coursepro.courseshop.entity.WalletAccount;
import com.coursepro.courseshop.entity.WalletReconciliationLog;
import com.coursepro.courseshop.repository.WalletAccountRepository;
import com.coursepro.courseshop.repository.WalletLedgerEntryRepository;
import com.coursepro.courseshop.repository.WalletReconciliationLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Component
@RequiredArgsConstructor
@Slf4j
public class WalletReconciliationJob {

    private final WalletAccountRepository walletAccountRepository;
    private final WalletLedgerEntryRepository walletLedgerEntryRepository;
    private final WalletReconciliationLogRepository walletReconciliationLogRepository;

    @Scheduled(cron = "0 0 2 * * *")
    @Transactional
    public void reconcileWallets() {
        for (WalletAccount w : walletAccountRepository.findAll()) {
            long sum = walletLedgerEntryRepository.sumAmountByWalletId(w.getId());
            if (sum != w.getBalanceMinor()) {
                long disc = Math.abs(sum - w.getBalanceMinor());
                log.warn("Wallet {} mismatch ledgerSum={} balance={}", w.getId(), sum, w.getBalanceMinor());
                walletReconciliationLogRepository.save(WalletReconciliationLog.builder()
                        .user(w.getUser())
                        .computedBalanceMinor(w.getBalanceMinor())
                        .ledgerSumMinor(sum)
                        .discrepancyMinor(disc)
                        .checkedAt(Instant.now())
                        .build());
            }
        }
    }
}

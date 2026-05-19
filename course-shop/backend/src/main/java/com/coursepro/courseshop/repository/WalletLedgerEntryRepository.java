package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.WalletLedgerEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface WalletLedgerEntryRepository extends JpaRepository<WalletLedgerEntry, Long> {

    List<WalletLedgerEntry> findTop10ByWalletAccountIdOrderByCreatedAtDesc(Long walletAccountId);

    List<WalletLedgerEntry> findTop100ByWalletAccountIdOrderByCreatedAtDesc(Long walletAccountId);

    @Query("SELECT COALESCE(SUM(e.amountMinor), 0) FROM WalletLedgerEntry e WHERE e.walletAccount.id = :walletId")
    long sumAmountByWalletId(@Param("walletId") Long walletId);
}

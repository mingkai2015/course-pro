package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.WalletAccount;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface WalletAccountRepository extends JpaRepository<WalletAccount, Long> {

    /** Read-only lookup (e.g. balance display). */
    Optional<WalletAccount> findByUser_Id(long userId);

    /**
     * Mutations: SELECT ... FOR UPDATE row lock.
     * Caller must be in {@code @Transactional}; otherwise the lock is released immediately.
     * Use for any balance change (debit, credit, etc.).
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT w FROM WalletAccount w WHERE w.user.id = :userId")
    Optional<WalletAccount> findByUserIdForUpdate(@Param("userId") long userId);
}

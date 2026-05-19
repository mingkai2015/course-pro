package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.WalletAccount;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface WalletAccountRepository extends JpaRepository<WalletAccount, Long> {

    /** 只读查询，用于余额展示等非修改场景 */
    Optional<WalletAccount> findByUser_Id(long userId);

    /**
     * 写操作专用：SELECT ... FOR UPDATE 行级锁。
     * 调用方必须在 @Transactional 方法内，否则锁会立即释放。
     * 适用场景：扣款、充值等一切修改余额的操作。
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT w FROM WalletAccount w WHERE w.user.id = :userId")
    Optional<WalletAccount> findByUserIdForUpdate(@Param("userId") long userId);
}

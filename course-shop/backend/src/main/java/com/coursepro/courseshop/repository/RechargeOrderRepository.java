package com.coursepro.courseshop.repository;

import com.coursepro.courseshop.entity.RechargeOrder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RechargeOrderRepository extends JpaRepository<RechargeOrder, Long> {

    Optional<RechargeOrder> findByStripeCheckoutSessionId(String sessionId);
}

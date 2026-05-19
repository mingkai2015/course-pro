package com.coursepro.courseshop.controller;

import com.coursepro.courseshop.dto.assistant.AssistantEnrollmentView;
import com.coursepro.courseshop.dto.assistant.AssistantOrderView;
import com.coursepro.courseshop.dto.assistant.AssistantUserSnapshotView;
import com.coursepro.courseshop.dto.assistant.AssistantWalletView;
import com.coursepro.courseshop.security.SecurityUtils;
import com.coursepro.courseshop.service.AssistantService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/assistant")
@RequiredArgsConstructor
public class AssistantController {

    private final AssistantService assistantService;

    @GetMapping("/wallet/summary")
    public AssistantWalletView walletSummary(Authentication authentication) {
        long userId = SecurityUtils.requireUserId(authentication);
        return assistantService.walletSummary(userId);
    }

    @GetMapping("/orders")
    public List<AssistantOrderView> orders(Authentication authentication) {
        long userId = SecurityUtils.requireUserId(authentication);
        return assistantService.listMyOrders(userId);
    }

    @GetMapping("/orders/{id}")
    public AssistantOrderView orderDetail(Authentication authentication, @PathVariable long id) {
        long userId = SecurityUtils.requireUserId(authentication);
        return assistantService.getMyOrder(userId, id);
    }

    @GetMapping("/enrollments")
    public List<AssistantEnrollmentView> enrollments(Authentication authentication) {
        long userId = SecurityUtils.requireUserId(authentication);
        return assistantService.listEnrollments(userId);
    }

    /** Profile + wallet (extended ledger) + orders + enrollments in one response (for AI assistant). */
    @GetMapping("/me/snapshot")
    public AssistantUserSnapshotView meSnapshot(Authentication authentication) {
        long userId = SecurityUtils.requireUserId(authentication);
        return assistantService.userSnapshot(userId);
    }
}

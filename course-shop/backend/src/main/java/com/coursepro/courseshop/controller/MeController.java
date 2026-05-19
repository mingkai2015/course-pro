package com.coursepro.courseshop.controller;

import com.coursepro.courseshop.dto.me.CreateLeaveRequest;
import com.coursepro.courseshop.dto.me.EnrollmentListResponse;
import com.coursepro.courseshop.dto.me.LeaveRequestDto;
import com.coursepro.courseshop.dto.purchase.PurchaseOrderResponse;
import com.coursepro.courseshop.dto.wallet.WalletSummaryResponse;
import com.coursepro.courseshop.security.CourseShopJwtPrincipal;
import com.coursepro.courseshop.security.SecurityUtils;
import com.coursepro.courseshop.service.LeaveRequestService;
import com.coursepro.courseshop.service.MeEnrollmentService;
import com.coursepro.courseshop.service.PurchaseService;
import com.coursepro.courseshop.service.WalletService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class MeController {

    private final WalletService walletService;
    private final PurchaseService purchaseService;
    private final MeEnrollmentService meEnrollmentService;
    private final LeaveRequestService leaveRequestService;

    @GetMapping
    public Map<String, Object> me(Authentication authentication) {
        long userId = SecurityUtils.requireUserId(authentication);
        CourseShopJwtPrincipal p = (CourseShopJwtPrincipal) authentication.getPrincipal();
        return Map.of("id", userId, "email", p.getEmail(), "role", p.getRole().name());
    }

    @GetMapping("/wallet/summary")
    public WalletSummaryResponse walletSummary(Authentication authentication) {
        long userId = SecurityUtils.requireUserId(authentication);
        return walletService.walletSummary(userId);
    }

    @GetMapping("/orders")
    public List<PurchaseOrderResponse> orders(Authentication authentication) {
        long userId = SecurityUtils.requireUserId(authentication);
        return purchaseService.listMyOrders(userId);
    }

    @GetMapping("/orders/{id}")
    public PurchaseOrderResponse orderDetail(Authentication authentication, @PathVariable long id) {
        long userId = SecurityUtils.requireUserId(authentication);
        return purchaseService.getMyOrder(userId, id);
    }

    @GetMapping("/enrollments")
    public EnrollmentListResponse enrollments(Authentication authentication) {
        long userId = SecurityUtils.requireUserId(authentication);
        return meEnrollmentService.list(userId);
    }

    // ── Leave requests ────────────────────────────────────────

    @GetMapping("/leaves")
    public List<LeaveRequestDto> listLeaves(Authentication authentication) {
        long userId = SecurityUtils.requireUserId(authentication);
        return leaveRequestService.listForUser(userId);
    }

    @PostMapping("/leaves")
    @ResponseStatus(HttpStatus.CREATED)
    public LeaveRequestDto createLeave(Authentication authentication,
                                       @Valid @RequestBody CreateLeaveRequest req) {
        long userId = SecurityUtils.requireUserId(authentication);
        return leaveRequestService.create(userId, req);
    }
}

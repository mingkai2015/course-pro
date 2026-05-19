package com.coursepro.courseshop.controller;

import com.coursepro.courseshop.dto.purchase.PurchaseOrderRequest;
import com.coursepro.courseshop.dto.purchase.PurchaseOrderResponse;
import com.coursepro.courseshop.dto.purchase.PurchasePreviewRequest;
import com.coursepro.courseshop.dto.purchase.PurchasePreviewResponse;
import com.coursepro.courseshop.security.SecurityUtils;
import com.coursepro.courseshop.service.PurchaseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/purchase/orders")
@RequiredArgsConstructor
public class PurchaseController {

    private final PurchaseService purchaseService;

    @PostMapping("/preview")
    public PurchasePreviewResponse preview(Authentication authentication, @Valid @RequestBody PurchasePreviewRequest request) {
        long userId = SecurityUtils.requireUserId(authentication);
        return purchaseService.preview(userId, request);
    }

    @PostMapping
    public PurchaseOrderResponse placeOrder(Authentication authentication, @Valid @RequestBody PurchaseOrderRequest request) {
        long userId = SecurityUtils.requireUserId(authentication);
        return purchaseService.placeOrder(userId, request);
    }
}

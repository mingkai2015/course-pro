package com.coursepro.courseshop.controller;

import com.coursepro.courseshop.dto.wallet.StartRechargeRequest;
import com.coursepro.courseshop.dto.wallet.StartRechargeResponse;
import com.coursepro.courseshop.security.SecurityUtils;
import com.coursepro.courseshop.service.WalletService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/wallet")
@RequiredArgsConstructor
public class WalletRestController {

    private final WalletService walletService;

    @PostMapping("/recharges")
    public StartRechargeResponse startRecharge(Authentication authentication, @Valid @RequestBody StartRechargeRequest request) {
        long userId = SecurityUtils.requireUserId(authentication);
        return walletService.startRecharge(userId, request);
    }
}

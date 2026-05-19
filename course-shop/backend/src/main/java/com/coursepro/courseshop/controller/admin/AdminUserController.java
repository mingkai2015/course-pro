package com.coursepro.courseshop.controller.admin;

import com.coursepro.courseshop.dto.admin.AdminRoleUpdateRequest;
import com.coursepro.courseshop.dto.admin.AdminUserDetailResponse;
import com.coursepro.courseshop.dto.admin.AdminUserListItem;
import com.coursepro.courseshop.dto.admin.AdminWalletAdjustRequest;
import com.coursepro.courseshop.service.AdminUserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private final AdminUserService adminUserService;

    @GetMapping
    public Page<AdminUserListItem> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String email) {
        return adminUserService.listUsers(page, size, email);
    }

    @GetMapping("/{id}")
    public AdminUserDetailResponse get(@PathVariable Long id) {
        return adminUserService.getUser(id);
    }

    @PutMapping("/{id}/role")
    public AdminUserDetailResponse updateRole(
            @PathVariable Long id,
            @Valid @RequestBody AdminRoleUpdateRequest request) {
        return adminUserService.updateRole(id, request);
    }

    @PostMapping("/{id}/wallet/adjust")
    public void adjustWallet(
            @PathVariable Long id,
            @Valid @RequestBody AdminWalletAdjustRequest request) {
        adminUserService.adjustWallet(id, request);
    }
}

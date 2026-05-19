package com.coursepro.courseshop.controller.admin;

import com.coursepro.courseshop.dto.admin.AdminStatsResponse;
import com.coursepro.courseshop.service.AdminStatsService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/stats")
@RequiredArgsConstructor
public class AdminStatsController {

    private final AdminStatsService adminStatsService;

    @GetMapping
    public AdminStatsResponse stats() {
        return adminStatsService.getStats();
    }
}

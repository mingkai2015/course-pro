package com.coursepro.courseshop.controller.admin;

import com.coursepro.courseshop.dto.admin.AdminConversationDetailResponse;
import com.coursepro.courseshop.dto.admin.AdminConversationListItem;
import com.coursepro.courseshop.dto.admin.AdminTraceDto;
import com.coursepro.courseshop.service.AdminConversationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/conversations")
@RequiredArgsConstructor
public class AdminConversationController {

    private final AdminConversationService adminConversationService;

    @GetMapping
    public Page<AdminConversationListItem> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return adminConversationService.listConversations(page, size);
    }

    @GetMapping("/{id}")
    public AdminConversationDetailResponse get(@PathVariable Long id) {
        return adminConversationService.getConversation(id);
    }

    @GetMapping("/{id}/traces")
    public List<AdminTraceDto> traces(@PathVariable Long id) {
        return adminConversationService.getTraces(id);
    }
}

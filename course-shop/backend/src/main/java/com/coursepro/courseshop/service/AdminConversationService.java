package com.coursepro.courseshop.service;

import com.coursepro.courseshop.dto.admin.AdminConversationDetailResponse;
import com.coursepro.courseshop.dto.admin.AdminConversationListItem;
import com.coursepro.courseshop.dto.admin.AdminMessageDto;
import com.coursepro.courseshop.dto.admin.AdminTraceDto;
import com.coursepro.courseshop.dto.admin.AdminTraceStepDto;
import com.coursepro.courseshop.entity.ai.AiConversation;
import com.coursepro.courseshop.entity.ai.AiMessageTrace;
import com.coursepro.courseshop.enums.ErrorCode;
import com.coursepro.courseshop.exception.BusinessException;
import com.coursepro.courseshop.repository.ai.AiChatMessageRepository;
import com.coursepro.courseshop.repository.ai.AiConversationRepository;
import com.coursepro.courseshop.repository.ai.AiMessageTraceRepository;
import com.coursepro.courseshop.repository.ai.AiTraceStepRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminConversationService {

    private final AiConversationRepository aiConversationRepository;
    private final AiChatMessageRepository aiChatMessageRepository;
    private final AiMessageTraceRepository aiMessageTraceRepository;
    private final AiTraceStepRepository aiTraceStepRepository;

    @Transactional(readOnly = true)
    public Page<AdminConversationListItem> listConversations(int page, int size) {
        PageRequest pageable = PageRequest.of(page, size);
        return aiConversationRepository.findAllByOrderByLastActiveDesc(pageable)
                .map(c -> {
                    String preview = aiChatMessageRepository.findFirstContentByConversationId(c.getId());
                    String previewText = preview != null && preview.length() > 100
                            ? preview.substring(0, 100) + "..."
                            : preview;
                    return new AdminConversationListItem(
                            c.getId(),
                            c.getSessionId(),
                            c.getCreatedAt(),
                            c.getLastActive(),
                            c.getMessageCount(),
                            previewText
                    );
                });
    }

    @Transactional(readOnly = true)
    public AdminConversationDetailResponse getConversation(Long id) {
        AiConversation conv = aiConversationRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        List<AdminMessageDto> messages = aiChatMessageRepository
                .findAllByConversationIdOrderByCreatedAt(id)
                .stream()
                .map(m -> new AdminMessageDto(
                        m.getId(),
                        m.getRole(),
                        m.getContent(),
                        m.getCreatedAt() != null ? m.getCreatedAt().toInstant() : null
                ))
                .toList();
        return new AdminConversationDetailResponse(
                conv.getId(),
                conv.getSessionId(),
                conv.getCreatedAt(),
                conv.getLastActive(),
                conv.getMessageCount(),
                messages
        );
    }

    @Transactional(readOnly = true)
    public List<AdminTraceDto> getTraces(Long conversationId) {
        AiConversation conv = aiConversationRepository.findById(conversationId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        List<AiMessageTrace> traces = aiMessageTraceRepository
                .findAllBySessionIdOrderByCreatedAt(conv.getSessionId());
        return traces.stream().map(trace -> {
            List<AdminTraceStepDto> steps = aiTraceStepRepository
                    .findAllByTraceIdOrderByStepOrder(trace.getId())
                    .stream()
                    .map(s -> new AdminTraceStepDto(
                            s.getStepOrder(),
                            s.getNodeType(),
                            s.getNodeName(),
                            s.getStatus(),
                            s.getInputText(),
                            s.getOutputText(),
                            s.getDurationMs()
                    ))
                    .toList();
            return new AdminTraceDto(
                    trace.getId(),
                    trace.getRunId(),
                    trace.getAgent(),
                    trace.getTotalDurationMs(),
                    steps
            );
        }).toList();
    }
}

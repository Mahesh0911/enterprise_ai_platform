
package com.enterprise.ai.chat.controller;

import com.enterprise.ai.ai.dto.ChatRequest;
import com.enterprise.ai.chat.dto.*;
import com.enterprise.ai.chat.service.ConversationService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/ai/conversations")
public class ConversationController {

    private final ConversationService conversationService;

    public ConversationController(
            ConversationService conversationService) {
        this.conversationService = conversationService;
    }

    @PostMapping
    public ResponseEntity<ConversationResponse> create(
            Authentication authentication,
            @Valid @RequestBody(required = false)
            CreateConversationRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(conversationService.create(
                        authentication.getName(), request));
    }

    @GetMapping
    public ResponseEntity<List<ConversationResponse>> list(
            Authentication authentication) {

        return ResponseEntity.ok(
                conversationService.list(authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ConversationDetailResponse> get(
            Authentication authentication,
            @PathVariable UUID id) {

        return ResponseEntity.ok(
                conversationService.get(
                        authentication.getName(), id));
    }

    @PostMapping("/{id}/messages")
    public ResponseEntity<ChatMessageResponse> sendMessage(
            Authentication authentication,
            @PathVariable UUID id,
            @Valid @RequestBody ChatRequest request) {

        return ResponseEntity.ok(
                conversationService.sendMessage(
                        authentication.getName(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            Authentication authentication,
            @PathVariable UUID id) {

        conversationService.delete(
                authentication.getName(), id);

        return ResponseEntity.noContent().build();
    }
}

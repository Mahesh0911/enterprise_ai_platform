
package com.enterprise.ai.ai.controller;

import com.enterprise.ai.ai.dto.ChatRequest;
import com.enterprise.ai.ai.dto.ChatResponse;
import com.enterprise.ai.ai.service.RagService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ai")
public class RagController {

    private final RagService ragService;

    public RagController(RagService ragService) {
        this.ragService = ragService;
    }

    @PostMapping("/chat")
    public ResponseEntity<ChatResponse> chat(
            @Valid @RequestBody ChatRequest request,
            Authentication authentication) {

        ChatResponse response = ragService.ask(
                authentication.getName(),
                request
        );

        return ResponseEntity.ok(response);
    }
}


package com.enterprise.ai.ai.controller;

import com.enterprise.ai.ai.dto.EmbeddingTestRequest;
import com.enterprise.ai.ai.service.DocumentEmbeddingService;
import com.enterprise.ai.ai.service.EmbeddingService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import org.springframework.security.core.Authentication;
import java.util.UUID;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/ai")
public class EmbeddingController {

    private final EmbeddingService embeddingService;

    private final DocumentEmbeddingService documentEmbeddingService;


    public EmbeddingController(EmbeddingService embeddingService, DocumentEmbeddingService documentEmbeddingService1) {
        this.embeddingService = embeddingService;
        this.documentEmbeddingService=documentEmbeddingService1;
    }

    @PostMapping("/embeddings/test")
    public ResponseEntity<Map<String, Object>> testEmbedding(
            @Valid @RequestBody EmbeddingTestRequest request) {

        int dimensions = embeddingService.getEmbeddingDimension(
                request.text()
        );

        return ResponseEntity.ok(
                Map.of(
                        "status", "SUCCESS",
                        "message", "Embedding generated successfully",
                        "dimensions", dimensions
                )
        );
    }


    @PostMapping("/documents/{id}/embeddings")
    public ResponseEntity<Map<String, Object>> generateDocumentEmbeddings(
            @PathVariable UUID id,
            Authentication authentication) {

        int count = documentEmbeddingService.generateEmbeddings(
                id,
                authentication.getName()
        );

        return ResponseEntity.ok(
                Map.of(
                        "status", "SUCCESS",
                        "message", "Document embeddings generated successfully",
                        "chunksProcessed", count
                )
        );
    }

}

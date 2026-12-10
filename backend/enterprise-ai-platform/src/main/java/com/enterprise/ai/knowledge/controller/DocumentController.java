
package com.enterprise.ai.knowledge.controller;

import com.enterprise.ai.knowledge.dto.DocumentDetailResponse;
import com.enterprise.ai.knowledge.dto.DocumentResponse;
import com.enterprise.ai.knowledge.dto.UpdateDocumentContentRequest;
import com.enterprise.ai.knowledge.service.DocumentService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/documents")
public class DocumentController {

    private final DocumentService documentService;

    public DocumentController(
            DocumentService documentService
    ) {
        this.documentService = documentService;
    }

    @PostMapping(
            value = "/upload",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<DocumentResponse> upload(
            @RequestParam("file") MultipartFile file,
            Authentication authentication
    ) {

        DocumentResponse response =
                documentService.upload(
                        file,
                        authentication.getName()
                );

        return ResponseEntity
                .status(HttpStatus.ACCEPTED)
                .body(response);
    }

    @GetMapping
    public ResponseEntity<List<DocumentResponse>> getDocuments(
            Authentication authentication
    ) {

        return ResponseEntity.ok(
                documentService.getDocuments(
                        authentication.getName()
                )
        );
    }


    @GetMapping("/{id}")
    public ResponseEntity<DocumentDetailResponse> getDocument(
            @PathVariable UUID id,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                documentService.getDocument(id, authentication.getName())
        );
    }

    @PutMapping("/{id}/content")
    public ResponseEntity<DocumentDetailResponse> updateDocumentContent(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateDocumentContentRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                documentService.updateDocumentContent(
                        id,
                        authentication.getName(),
                        request.content()
                )
        );
    }


    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDocument(
            @PathVariable UUID id,
            Authentication authentication
    ) throws IOException {

        documentService.deleteDocument(id, authentication.getName());

        return ResponseEntity.noContent().build();
    }


    @PostMapping("/{id}/reprocess")
    public ResponseEntity<Void> reprocessDocument(
            @PathVariable UUID id,
            Authentication authentication
    ) {
        documentService.reprocessDocument(
                id,
                authentication.getName()
        );

        return ResponseEntity.accepted().build();
    }

}

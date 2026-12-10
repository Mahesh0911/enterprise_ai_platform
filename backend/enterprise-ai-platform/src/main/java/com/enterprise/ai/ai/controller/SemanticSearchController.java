
package com.enterprise.ai.ai.controller;

import com.enterprise.ai.ai.dto.SemanticSearchRequest;
import com.enterprise.ai.ai.dto.SemanticSearchResult;
import com.enterprise.ai.ai.service.SemanticSearchService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/ai")
public class SemanticSearchController {

    private final SemanticSearchService searchService;

    public SemanticSearchController(
            SemanticSearchService searchService) {
        this.searchService = searchService;
    }

    @PostMapping("/search")
    public ResponseEntity<List<SemanticSearchResult>> search(
            @Valid @RequestBody SemanticSearchRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                searchService.search(
                        authentication.getName(),
                        request
                )
        );
    }
}

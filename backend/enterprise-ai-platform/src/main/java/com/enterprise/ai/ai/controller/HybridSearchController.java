package com.enterprise.ai.ai.controller;

import com.enterprise.ai.ai.dto.HybridSearchResult;
import com.enterprise.ai.ai.dto.SemanticSearchRequest;
import com.enterprise.ai.ai.service.HybridSearchService;

import jakarta.validation.Valid;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/ai")
public class HybridSearchController {

    private final HybridSearchService hybridSearchService;

    public HybridSearchController(
            HybridSearchService hybridSearchService
    ) {
        this.hybridSearchService = hybridSearchService;
    }

    @PostMapping("/hybrid-search")
    public List<HybridSearchResult> hybridSearch(
            @Valid @RequestBody SemanticSearchRequest request,
            Authentication authentication
    ) {
        return hybridSearchService.search(
                authentication.getName(),
                request.query(),
                request.topK()
        );
    }
}
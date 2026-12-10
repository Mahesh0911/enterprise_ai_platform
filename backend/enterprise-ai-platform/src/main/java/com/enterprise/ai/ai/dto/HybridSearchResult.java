package com.enterprise.ai.ai.dto;

import java.util.UUID;

public record HybridSearchResult(
        UUID chunkId,
        UUID documentId,
        String filename,
        String content,
        double semanticSimilarity,
        double keywordRank,
        double fusionScore
) {}
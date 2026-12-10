
package com.enterprise.ai.ai.dto;

import java.util.UUID;

public record SemanticSearchResult(
        UUID chunkId,
        UUID documentId,
        String filename,
        String content,
        double similarity
) {}


package com.enterprise.ai.knowledge.dto;

import java.time.Instant;
import java.util.UUID;

public record DocumentDetailResponse(
        UUID id,
        String filename,
        String status,
        long fileSize,
        Instant uploadedAt,
        String content
) {}

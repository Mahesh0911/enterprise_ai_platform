package com.enterprise.ai.ai.dto;

import java.util.UUID;

public record ChatSource(
        UUID chunkId,
        UUID documentId,
        String filename,
        double similarity,
        String content

) {}
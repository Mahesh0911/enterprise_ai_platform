
package com.enterprise.ai.chat.dto;

import java.util.UUID;

public record ChatSourceResponse(
        UUID documentId,
        UUID chunkId,
        String filename,
        String content,
        double similarity
) {}
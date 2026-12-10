
package com.enterprise.ai.knowledge.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateDocumentContentRequest(
        @NotBlank(message = "Document content cannot be empty")
        @Size(max = 2_000_000, message = "Document content is too large")
        String content
) {}

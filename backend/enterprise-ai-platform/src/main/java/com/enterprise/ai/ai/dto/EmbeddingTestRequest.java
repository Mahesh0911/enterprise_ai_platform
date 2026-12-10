
package com.enterprise.ai.ai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EmbeddingTestRequest(
        @NotBlank
        @Size(max = 8000)
        String text
) {}

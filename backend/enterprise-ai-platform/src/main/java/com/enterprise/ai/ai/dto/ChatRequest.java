
package com.enterprise.ai.ai.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChatRequest(

        @NotBlank(message = "Question cannot be empty")
        @Size(max = 4000, message = "Question is too long")
        String question,

        @Min(1)
        @Max(10)
        int topK

) {}


package com.enterprise.ai.ai.dto;

import java.util.List;

public record ChatResponse(
        String answer,
        List<ChatSource> sources
) {}

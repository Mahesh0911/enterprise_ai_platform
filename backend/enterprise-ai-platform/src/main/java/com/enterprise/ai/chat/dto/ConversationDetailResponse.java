
package com.enterprise.ai.chat.dto;

import java.util.List;
import java.util.UUID;

public record ConversationDetailResponse(
        UUID id,
        String title,
        List<ChatMessageResponse> messages
) {}

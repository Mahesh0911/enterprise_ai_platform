
package com.enterprise.ai.chat.repository;

import com.enterprise.ai.chat.entity.ChatMessageSource;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ChatMessageSourceRepository
        extends JpaRepository<ChatMessageSource, UUID> {

    List<ChatMessageSource> findByMessageId(UUID messageId);
}

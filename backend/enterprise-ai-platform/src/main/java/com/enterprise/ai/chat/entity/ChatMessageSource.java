
package com.enterprise.ai.chat.entity;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "chat_message_sources")
public class ChatMessageSource {

    @Id
    private UUID id;

    @Column(name = "message_id", nullable = false)
    private UUID messageId;

    @Column(name = "document_id", nullable = false)
    private UUID documentId;

    @Column(name = "chunk_id")
    private UUID chunkId;

    @Column(nullable = false, length = 500)
    private String filename;

    @Column(nullable = false)
    private double similarity;

    @Column(name = "source_content", columnDefinition = "TEXT")
    private String sourceContent;

    @PrePersist
    public void prePersist() {
        if (id == null) id = UUID.randomUUID();
    }

    public UUID getId() { return id; }
    public UUID getMessageId() { return messageId; }
    public UUID getDocumentId() { return documentId; }
    public UUID getChunkId() { return chunkId; }
    public String getFilename() { return filename; }
    public double getSimilarity() { return similarity; }

    public void setMessageId(UUID messageId) {
        this.messageId = messageId;
    }

    public void setDocumentId(UUID documentId) {
        this.documentId = documentId;
    }

    public void setChunkId(UUID chunkId) {
        this.chunkId = chunkId;
    }

    public void setFilename(String filename) {
        this.filename = filename;
    }

    public void setSimilarity(double similarity) {
        this.similarity = similarity;
    }

    public String getSourceContent() {
        return sourceContent;
    }

    public void setSourceContent(String sourceContent) {
        this.sourceContent = sourceContent;
    }
}

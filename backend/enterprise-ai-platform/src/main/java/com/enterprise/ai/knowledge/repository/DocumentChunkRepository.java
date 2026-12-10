package com.enterprise.ai.knowledge.repository;

import com.enterprise.ai.knowledge.entity.DocumentChunk;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface DocumentChunkRepository
        extends JpaRepository<DocumentChunk, UUID> {

    List<DocumentChunk> findByDocument_IdOrderByChunkIndex(UUID documentId);

    @Modifying(flushAutomatically = true)
    @Query("""
        DELETE FROM DocumentChunk c
        WHERE c.document.id = :documentId
    """)
    int deleteByDocumentId(@Param("documentId") UUID documentId);

    List<DocumentChunk> findByDocumentIdOrderByChunkIndex(UUID documentId);
}
package com.enterprise.ai.knowledge.repository;

import com.enterprise.ai.knowledge.entity.Document;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DocumentRepository
        extends JpaRepository<Document, UUID> {

    List<Document> findAllByUploadedByOrderByCreatedAtDesc(
            UUID uploadedBy
    );

    Optional<Document> findByIdAndUploadedBy(
            UUID id,
            UUID uploadedBy
    );
}
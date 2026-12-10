
package com.enterprise.ai.ai.service;

import com.enterprise.ai.knowledge.entity.Document;
import com.enterprise.ai.knowledge.entity.DocumentChunk;
import com.enterprise.ai.knowledge.entity.DocumentStatus;
import com.enterprise.ai.knowledge.repository.DocumentChunkRepository;
import com.enterprise.ai.knowledge.repository.DocumentEmbeddingRepository;
import com.enterprise.ai.knowledge.repository.DocumentRepository;
import com.enterprise.ai.user.entity.AppUser;
import com.enterprise.ai.user.repository.UserRepository;

import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class DocumentEmbeddingService {

    private final EmbeddingService embeddingService;
    private final DocumentChunkRepository chunkRepository;
    private final DocumentEmbeddingRepository embeddingRepository;
    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;

    public DocumentEmbeddingService(
            EmbeddingService embeddingService,
            DocumentChunkRepository chunkRepository,
            DocumentEmbeddingRepository embeddingRepository,
            DocumentRepository documentRepository,
            UserRepository userRepository) {

        this.embeddingService = embeddingService;
        this.chunkRepository = chunkRepository;
        this.embeddingRepository = embeddingRepository;
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
    }

    public int generateEmbeddings(UUID documentId, String email) {

        AppUser user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        Document document = documentRepository
                .findByIdAndUploadedBy(documentId, user.getId())
                .orElseThrow(() ->
                        new RuntimeException("Document not found"));

        if (document.getStatus() != DocumentStatus.COMPLETED) {
            throw new IllegalStateException(
                    "Only completed documents can be embedded"
            );
        }

        List<DocumentChunk> chunks =
                chunkRepository.findByDocumentIdOrderByChunkIndex(documentId);

        if (chunks.isEmpty()) {
            throw new IllegalStateException(
                    "No chunks available for this document"
            );
        }

        Map<UUID, float[]> embeddings = new LinkedHashMap<>();

        for (DocumentChunk chunk : chunks) {

            float[] vector = embeddingService.generateEmbedding(
                    chunk.getContent()
            );

            embeddings.put(chunk.getId(), vector);
        }

        // Persist vectors only after all embedding calls succeed
        embeddingRepository.updateEmbeddings(embeddings);

        return embeddings.size();
    }
}

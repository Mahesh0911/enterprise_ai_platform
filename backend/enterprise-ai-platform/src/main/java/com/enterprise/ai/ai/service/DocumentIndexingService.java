
package com.enterprise.ai.ai.service;

import com.enterprise.ai.knowledge.entity.Document;
import com.enterprise.ai.knowledge.entity.DocumentChunk;
import com.enterprise.ai.knowledge.entity.IndexingStatus;
import com.enterprise.ai.knowledge.repository.DocumentRepository;
import com.enterprise.ai.knowledge.repository.DocumentChunkRepository;
import com.enterprise.ai.knowledge.repository.DocumentEmbeddingRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class DocumentIndexingService {

    private static final Logger log =
            LoggerFactory.getLogger(DocumentIndexingService.class);

    private final DocumentRepository documentRepository;
    private final DocumentChunkRepository chunkRepository;
    private final DocumentEmbeddingRepository embeddingRepository;
    private final EmbeddingService embeddingService;

    public DocumentIndexingService(
            DocumentRepository documentRepository,
            DocumentChunkRepository chunkRepository,
            DocumentEmbeddingRepository embeddingRepository,
            EmbeddingService embeddingService) {

        this.documentRepository = documentRepository;
        this.chunkRepository = chunkRepository;
        this.embeddingRepository = embeddingRepository;
        this.embeddingService = embeddingService;
    }

    @Async("documentIndexingExecutor")
    public void indexDocument(UUID documentId) {

        try {
            log.info("Starting indexing for document: {}", documentId);

            Document document = documentRepository.findById(documentId)
                    .orElseThrow(() -> new IllegalStateException(
                            "Document not found: " + documentId));

            document.setIndexingStatus(IndexingStatus.PROCESSING);
            documentRepository.save(document);

            List<DocumentChunk> chunks =
                    chunkRepository.findByDocumentIdOrderByChunkIndex(
                            documentId);

            if (chunks.isEmpty()) {
                throw new IllegalStateException(
                        "No chunks found for document: " + documentId);
            }

            Map<UUID, float[]> embeddings = new LinkedHashMap<>();

            for (DocumentChunk chunk : chunks) {

                float[] vector =
                        embeddingService.generateEmbedding(
                                chunk.getContent());

                embeddings.put(chunk.getId(), vector);

                log.debug(
                        "Generated embedding for chunk {} of document {}",
                        chunk.getId(), documentId);
            }

            // Persist all generated vectors.
            embeddingRepository.updateEmbeddings(embeddings);

            document = documentRepository.findById(documentId)
                    .orElseThrow();

            document.setIndexingStatus(IndexingStatus.COMPLETED);
            documentRepository.save(document);

            log.info(
                    "Indexing completed for document {}. Chunks indexed: {}",
                    documentId, embeddings.size());

        } catch (Exception exception) {

            log.error(
                    "Document indexing failed for {}",
                    documentId, exception);

            documentRepository.findById(documentId)
                    .ifPresent(document -> {
                        document.setIndexingStatus(IndexingStatus.FAILED);
                        documentRepository.save(document);
                    });
        }
    }
}

package com.enterprise.ai.knowledge.service;

import com.enterprise.ai.knowledge.entity.*;
import com.enterprise.ai.knowledge.processor.DocumentTextExtractor;
import com.enterprise.ai.knowledge.repository.*;
import com.enterprise.ai.ai.event.DocumentIndexingEvent;
import org.springframework.context.ApplicationEventPublisher;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Path;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

@Service
public class DocumentProcessingWorker {

    private final DocumentRepository documentRepository;
    private final DocumentChunkRepository chunkRepository;
    private final DocumentTextExtractor extractor;
    private final DocumentChunkingService chunkingService;
    private final DocumentStorageService storageService;
    private final ApplicationEventPublisher eventPublisher;

    public DocumentProcessingWorker(
            DocumentRepository documentRepository,
            DocumentChunkRepository chunkRepository,
            DocumentTextExtractor extractor,
            DocumentChunkingService chunkingService,
            DocumentStorageService storageService, ApplicationEventPublisher eventPublisher
    ) {
        this.documentRepository = documentRepository;
        this.chunkRepository = chunkRepository;
        this.extractor = extractor;
        this.chunkingService = chunkingService;
        this.storageService = storageService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public void process(UUID documentId) throws Exception {

        Document document = documentRepository.findById(documentId)
                .orElseThrow();

        document.setStatus(DocumentStatus.PROCESSING);

        String text = extractor.extract(
                storageService.getPath(document.getStoragePath())
        );

        List<String> chunks = chunkingService.chunkText(text);

        if (chunks.isEmpty()) {
            throw new IllegalStateException("No text chunks found");
        }

        chunkRepository.deleteByDocumentId(documentId);

        List<DocumentChunk> entities =
                IntStream.range(0, chunks.size())
                        .mapToObj(index -> {
                            DocumentChunk chunk = new DocumentChunk();
                            chunk.setDocument(document);
                            chunk.setChunkIndex(index);
                            chunk.setContent(chunks.get(index));
                            return chunk;
                        })
                        .toList();

        chunkRepository.saveAll(entities);

        // Trigger indexing after this transaction commits.
        eventPublisher.publishEvent(
                new DocumentIndexingEvent(documentId)
        );

        document.setIndexingStatus(IndexingStatus.PENDING);

        document.setExtractedText(text);
        document.setErrorMessage(null);
        document.setStatus(DocumentStatus.COMPLETED);
    }
}
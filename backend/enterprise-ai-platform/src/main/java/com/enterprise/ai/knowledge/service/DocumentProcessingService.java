package com.enterprise.ai.knowledge.service;

import com.enterprise.ai.knowledge.entity.DocumentStatus;
import com.enterprise.ai.knowledge.repository.DocumentRepository;

import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class DocumentProcessingService {

    private final DocumentProcessingWorker worker;
    private final DocumentRepository repository;

    public DocumentProcessingService(
            DocumentProcessingWorker worker,
            DocumentRepository repository
    ) {
        this.worker = worker;
        this.repository = repository;
    }

    public void scheduleProcessing(UUID documentId) {
        processAsync(documentId);
    }

    @Async("documentTaskExecutor")
    public void processAsync(UUID documentId) {

        try {
            worker.process(documentId);
        } catch (Exception exception) {
            markFailed(documentId);
        }
    }

    @Transactional
    public void markFailed(UUID documentId) {
        repository.findById(documentId).ifPresent(document -> {
            document.setStatus(DocumentStatus.FAILED);
            document.setErrorMessage(
                    "Document processing failed"
            );
        });
    }
}
package com.enterprise.ai.knowledge.service;

import com.enterprise.ai.knowledge.dto.DocumentDetailResponse;
import com.enterprise.ai.knowledge.dto.DocumentResponse;
import com.enterprise.ai.knowledge.entity.*;
import com.enterprise.ai.knowledge.repository.DocumentChunkRepository;
import com.enterprise.ai.knowledge.repository.DocumentRepository;
import com.enterprise.ai.user.entity.AppUser;
import com.enterprise.ai.user.repository.UserRepository;

import org.apache.tika.Tika;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class DocumentService {

    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024;

    private static final Set<String> ALLOWED_TYPES = Set.of(
            "application/pdf",
            "pdf",
            "text/plain",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );

    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final DocumentStorageService storageService;
    private final DocumentProcessingService processingService;
    private final DocumentChunkRepository documentChunkRepository;
    private final DocumentChunkingService documentChunkingService;

    private final Tika tika = new Tika();

    public DocumentService(
            DocumentRepository documentRepository,
            UserRepository userRepository,
            DocumentStorageService storageService,
            DocumentProcessingService processingService,
            DocumentChunkRepository documentChunkRepository,
            DocumentChunkingService documentChunkingService
    ) {
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
        this.storageService = storageService;
        this.processingService = processingService;
        this.documentChunkRepository=documentChunkRepository;
        this.documentChunkingService=documentChunkingService;
    }

    @Transactional
    public DocumentResponse upload(
            MultipartFile file,
            String email
    ) {

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "File is empty"
            );
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    "Maximum file size is 10 MB"
            );
        }

        String filename = file.getOriginalFilename();

        if (filename == null || filename.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid filename"
            );
        }

        AppUser user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED
                ));

        String detectedType;

        try {
            detectedType = tika.detect(file.getInputStream());
        } catch (Exception exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unable to detect document format"
            );
        }

        if (!ALLOWED_TYPES.contains(detectedType)) {
            throw new ResponseStatusException(
                    HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "Only PDF, DOCX and TXT are supported"
            );
        }

        Document document = new Document();

        // Explicit UUID so storage and database share one identifier.
        document.setId(UUID.randomUUID());

        document.setOriginalFilename(
                filename.replaceAll("[\\\\/]", "_")
        );

        document.setContentType(detectedType);
        document.setFileSize(file.getSize());
        document.setUploadedBy(user.getId());
        document.setStatus(DocumentStatus.UPLOADED);

        try {
            String path = storageService.store(
                    file, document.getId()
            );

            document.setStoragePath(path);

        } catch (Exception exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to store document"
            );
        }
        document.setId(UUID.randomUUID());  
        Document saved = documentRepository.save(document);

        // Async processor runs after the upload transaction commits.
        processingService.scheduleProcessing(saved.getId());

        return new DocumentResponse(
                saved.getId(),
                saved.getOriginalFilename(),
                saved.getStatus().name(),
                saved.getFileSize(),
                saved.getCreatedAt(),
                saved.getIndexingStatus().name()
        );
    }

    @Transactional(readOnly = true)
    public List<DocumentResponse> getDocuments(String email) {

        AppUser user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED
                ));

        return documentRepository
                .findAllByUploadedByOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(document -> new DocumentResponse(
                        document.getId(),
                        document.getOriginalFilename(),
                        document.getStatus().name(),
                        document.getFileSize(),
                        document.getCreatedAt(),
                        document.getIndexingStatus().name()
                ))
                .toList();
    }


    @Transactional(readOnly = true)
    public DocumentDetailResponse getDocument(UUID documentId, String email) {

        AppUser user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Document document = documentRepository
                .findByIdAndUploadedBy(documentId, user.getId())
                .orElseThrow(() -> new RuntimeException("Document not found"));

        return new DocumentDetailResponse(
                document.getId(),
                document.getOriginalFilename(),
                document.getStatus().name(),
                document.getFileSize(),
                document.getCreatedAt(),
                document.getExtractedText()
        );
    }

    @Transactional
    public DocumentDetailResponse updateDocumentContent(
            UUID documentId,
            String email,
            String content
    ) {

        AppUser user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Document document = documentRepository
                .findByIdAndUploadedBy(documentId, user.getId())
                .orElseThrow(() -> new RuntimeException("Document not found"));

        if (content == null || content.isBlank()) {
            throw new IllegalArgumentException("Content cannot be empty");
        }

        // Update the extracted knowledge content
        document.setExtractedText(content);

        // Remove old chunks
        documentChunkRepository.deleteByDocumentId(documentId);

        // Generate fresh chunks from edited content
        List<String> chunks = documentChunkingService.chunkText(content);

        for (int i = 0; i < chunks.size(); i++) {
            DocumentChunk chunk = new DocumentChunk();
            chunk.setDocument(document);
            chunk.setChunkIndex(i);
            chunk.setContent(chunks.get(i));

            documentChunkRepository.save(chunk);

        }

        document.setStatus(DocumentStatus.COMPLETED);
        document.setErrorMessage(null);

        return new DocumentDetailResponse(
                document.getId(),
                document.getOriginalFilename(),
                document.getStatus().name(),
                document.getFileSize(),
                document.getCreatedAt(),
                document.getExtractedText()
        );
    }


    public void deleteDocument(UUID documentId, String email) throws IOException {

        AppUser user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Document document = documentRepository
                .findByIdAndUploadedBy(documentId, user.getId())
                .orElseThrow(() -> new RuntimeException("Document not found"));

        if (document.getStatus() == DocumentStatus.PROCESSING) {
            throw new IllegalStateException(
                    "Cannot delete a document while it is processing"
            );
        }

        // Delete the physical file
        storageService.delete(document.getStoragePath());

        // Delete the document record.
        // Its chunks are deleted through ON DELETE CASCADE.
        documentRepository.delete(document);
    }


    public void reprocessDocument(UUID documentId, String email) {

        AppUser user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Document document = documentRepository
                .findByIdAndUploadedBy(documentId, user.getId())
                .orElseThrow(() -> new RuntimeException("Document not found"));

        if (document.getStatus() == DocumentStatus.PROCESSING ||
                document.getStatus() == DocumentStatus.UPLOADED) {
            throw new IllegalStateException(
                    "Document is already queued or being processed"
            );
        }

        // Ensure the original uploaded file still exists
        Path filePath = storageService.getPath(
                document.getStoragePath()
        );

        if (!Files.exists(filePath)) {
            throw new IllegalStateException(
                    "Original uploaded file is missing"
            );
        }

        document.setStatus(DocumentStatus.UPLOADED);
        document.setErrorMessage(null);

        // Save first, so the async worker can read the committed state
        documentRepository.save(document);

        // Schedule processing through the separate async service bean
        processingService.scheduleProcessing(document.getId());
    }

}
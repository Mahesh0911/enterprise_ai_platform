
package com.enterprise.ai.knowledge.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.UUID;

@Service
public class DocumentStorageService {

    private final Path storageLocation;

    public DocumentStorageService(
            @Value("${app.document.storage-path}") String path
    ) throws IOException {

        this.storageLocation = Paths.get(path)
                .toAbsolutePath()
                .normalize();

        Files.createDirectories(storageLocation);
    }

    public String store(
            MultipartFile file,
            UUID documentId
    ) throws IOException {

        Path target = storageLocation
                .resolve(documentId.toString())
                .normalize();

        if (!target.startsWith(storageLocation)) {
            throw new SecurityException("Invalid storage path");
        }

        Files.copy(
                file.getInputStream(),
                target,
                StandardCopyOption.REPLACE_EXISTING
        );

        return target.toString();
    }

    public Path getPath(String storedPath) {
        Path path = Paths.get(storedPath)
                .toAbsolutePath()
                .normalize();

        if (!path.startsWith(storageLocation)) {
            throw new SecurityException("Invalid file path");
        }

        return path;
    }


    public void delete(String storagePath) throws IOException {
        Path path = Paths.get(storagePath).toAbsolutePath().normalize();

        if (!path.startsWith(storageLocation)) {
            throw new SecurityException("Invalid document storage path");
        }

        Files.deleteIfExists(path);
    }

}

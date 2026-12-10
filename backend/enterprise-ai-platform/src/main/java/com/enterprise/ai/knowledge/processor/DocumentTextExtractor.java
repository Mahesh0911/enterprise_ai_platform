package com.enterprise.ai.knowledge.processor;

import org.apache.tika.Tika;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.nio.file.Path;

@Component
public class DocumentTextExtractor {

    private final Tika tika = new Tika();

    public String extract(Path filePath) throws Exception {

        try (InputStream input = java.nio.file.Files
                .newInputStream(filePath)) {

            String extractedText = tika.parseToString(input);

            if (extractedText == null ||
                    extractedText.isBlank()) {
                throw new IllegalArgumentException(
                        "No readable text found in document"
                );
            }

            return extractedText;
        }
    }
}
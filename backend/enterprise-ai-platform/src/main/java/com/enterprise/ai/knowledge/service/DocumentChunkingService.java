
package com.enterprise.ai.knowledge.service;

import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class DocumentChunkingService {

    private static final int CHUNK_SIZE = 1000;
    private static final int OVERLAP = 200;

    public List<String> chunkText(String text) {

        List<String> chunks = new ArrayList<>();

        if (text == null || text.isBlank()) {
            return chunks;
        }

        String normalized = text.replaceAll("\\s+", " ").trim();

        int start = 0;

        while (start < normalized.length()) {

            int end = Math.min(
                    start + CHUNK_SIZE,
                    normalized.length()
            );

            // Prefer ending at a word boundary.
            if (end < normalized.length()) {
                int boundary = normalized.lastIndexOf(' ', end);

                if (boundary > start) {
                    end = boundary;
                }
            }

            String chunk = normalized
                    .substring(start, end)
                    .trim();

            if (!chunk.isEmpty()) {
                chunks.add(chunk);
            }

            if (end >= normalized.length()) {
                break;
            }

            start = end - OVERLAP;
        }

        return chunks;
    }
}

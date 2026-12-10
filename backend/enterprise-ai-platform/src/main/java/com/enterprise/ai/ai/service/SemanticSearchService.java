
package com.enterprise.ai.ai.service;

import com.enterprise.ai.ai.dto.SemanticSearchResult;
import com.enterprise.ai.ai.dto.SemanticSearchRequest;
import com.enterprise.ai.user.entity.AppUser;
import com.enterprise.ai.user.repository.UserRepository;
import com.enterprise.ai.knowledge.repository.DocumentEmbeddingRepository;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SemanticSearchService {

    private final EmbeddingService embeddingService;
    private final DocumentEmbeddingRepository embeddingRepository;
    private final UserRepository userRepository;

    public SemanticSearchService(
            EmbeddingService embeddingService,
            DocumentEmbeddingRepository embeddingRepository,
            UserRepository userRepository) {

        this.embeddingService = embeddingService;
        this.embeddingRepository = embeddingRepository;
        this.userRepository = userRepository;
    }

    public List<SemanticSearchResult> search(
            String email,
            SemanticSearchRequest request) {

        AppUser user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        float[] queryVector =
                embeddingService.generateEmbedding(request.query());

        return embeddingRepository.searchSimilarChunks(
                queryVector,
                user.getId(),
                request.topK()
        );
    }
}

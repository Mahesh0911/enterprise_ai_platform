package com.enterprise.ai.ai.service;

import com.enterprise.ai.ai.dto.HybridSearchResult;
import com.enterprise.ai.ai.dto.KeywordSearchResult;
import com.enterprise.ai.ai.dto.SemanticSearchResult;
import com.enterprise.ai.knowledge.repository.DocumentEmbeddingRepository;
import com.enterprise.ai.user.entity.AppUser;
import com.enterprise.ai.user.repository.UserRepository;

import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class HybridSearchService {

    private static final int RRF_K = 60;

    private final EmbeddingService embeddingService;
    private final DocumentEmbeddingRepository embeddingRepository;
    private final UserRepository userRepository;

    public HybridSearchService(
            EmbeddingService embeddingService,
            DocumentEmbeddingRepository embeddingRepository,
            UserRepository userRepository
    ) {
        this.embeddingService = embeddingService;
        this.embeddingRepository = embeddingRepository;
        this.userRepository = userRepository;
    }

    public List<HybridSearchResult> search(
            String email,
            String query,
            int topK
    ) {
        AppUser user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        // 1. Generate query embedding
        float[] queryEmbedding =
                embeddingService.generateEmbedding(query);

        // 2. Retrieve semantic results
        List<SemanticSearchResult> semanticResults =
                embeddingRepository.searchSimilarChunks(
                        queryEmbedding,
                        user.getId(),
                        topK
                );

        // 3. Retrieve keyword results
        List<KeywordSearchResult> keywordResults =
                embeddingRepository.searchKeywordChunks(
                        query,
                        user.getId(),
                        topK
                );

        // 4. Store fused results by chunk ID
        Map<UUID, HybridSearchResult> fusedResults =
                new HashMap<>();

        // 5. Add semantic ranking
        for (int i = 0; i < semanticResults.size(); i++) {

            SemanticSearchResult result = semanticResults.get(i);

            double score = calculateRrfScore(i + 1);

            fusedResults.put(
                    result.chunkId(),
                    new HybridSearchResult(
                            result.chunkId(),
                            result.documentId(),
                            result.filename(),
                            result.content(),
                            result.similarity(),
                            0.0,
                            score
                    )
            );
        }

        // 6. Add keyword ranking
        for (int i = 0; i < keywordResults.size(); i++) {

            KeywordSearchResult result = keywordResults.get(i);

            double score = calculateRrfScore(i + 1);

            HybridSearchResult existing =
                    fusedResults.get(result.chunkId());

            if (existing != null) {

                fusedResults.put(
                        result.chunkId(),
                        new HybridSearchResult(
                                existing.chunkId(),
                                existing.documentId(),
                                existing.filename(),
                                existing.content(),
                                existing.semanticSimilarity(),
                                result.keywordRank(),
                                existing.fusionScore() + score
                        )
                );

            } else {

                fusedResults.put(
                        result.chunkId(),
                        new HybridSearchResult(
                                result.chunkId(),
                                result.documentId(),
                                result.filename(),
                                result.content(),
                                0.0,
                                result.keywordRank(),
                                score
                        )
                );
            }
        }

        // 7. Sort by combined relevance
        return fusedResults.values()
                .stream()
                .sorted(
                        Comparator.comparingDouble(
                                HybridSearchResult::fusionScore
                        ).reversed()
                )
                .limit(topK)
                .toList();
    }

    private double calculateRrfScore(int rank) {
        return 1.0 / (RRF_K + rank);
    }
}
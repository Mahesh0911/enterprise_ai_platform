package com.enterprise.ai.ai.service;

import com.enterprise.ai.ai.dto.HybridSearchResult;
import com.enterprise.ai.ai.dto.RerankedSearchResult;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import dev.langchain4j.model.chat.ChatModel;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class RerankingService {

    private final ChatModel chatModel;
    private final ObjectMapper objectMapper;

    public RerankingService(
            ChatModel chatModel
    ) {
        this.chatModel = chatModel;
        this.objectMapper = new ObjectMapper();
    }

    public List<RerankedSearchResult> rerank(
            String question,
            List<HybridSearchResult> candidates,
            int topK
    ) {

        if (candidates == null || candidates.isEmpty() || topK <= 0) {
            return List.of();
        }

        return candidates.stream()

                // Convert hybrid results into reranked results.
                .map(candidate -> new RerankedSearchResult(
                        candidate.chunkId(),
                        candidate.documentId(),
                        candidate.filename(),
                        candidate.content(),
                        candidate.semanticSimilarity(),
                        candidate.keywordRank(),
                        candidate.fusionScore(),

                        // Use the existing hybrid fusion score.
                        candidate.fusionScore()
                ))

                // Highest relevance score first.
                .sorted(
                        Comparator.comparingDouble(
                                RerankedSearchResult::rerankScore
                        ).reversed()
                )

                // Return only the required top K.
                .limit(topK)

                .toList();
    }

    private String buildCandidateJson(
            List<HybridSearchResult> candidates
    ) throws Exception {

        List<Map<String, Object>> data =
                new ArrayList<>();

        for (int i = 0; i < candidates.size(); i++) {

            HybridSearchResult candidate = candidates.get(i);

            Map<String, Object> item = new LinkedHashMap<>();

            item.put("index", i);
            item.put("filename", candidate.filename());
            item.put("content", candidate.content());

            data.add(item);
        }

        return objectMapper.writeValueAsString(data);
    }

    private List<RerankedSearchResult> parseRanking(
            String response,
            List<HybridSearchResult> candidates,
            int topK
    ) throws Exception {

        String json = cleanResponse(response);

        JsonNode root = objectMapper.readTree(json);
        JsonNode ranking = root.path("ranking");

        if (!ranking.isArray()) {
            return fallbackRanking(candidates, topK);
        }

        List<RerankedSearchResult> results =
                new ArrayList<>();

        Set<Integer> processedIndexes = new HashSet<>();

        for (JsonNode item : ranking) {

            int index = item.path("index").asInt(-1);
            double score = item.path("score").asDouble(-1);

            if (index < 0 ||
                    index >= candidates.size() ||
                    !Double.isFinite(score) ||
                    score < 0 ||
                    score > 1 ||
                    !processedIndexes.add(index)) {
                continue;
            }

            HybridSearchResult candidate =
                    candidates.get(index);

            results.add(new RerankedSearchResult(
                    candidate.chunkId(),
                    candidate.documentId(),
                    candidate.filename(),
                    candidate.content(),
                    candidate.semanticSimilarity(),
                    candidate.keywordRank(),
                    candidate.fusionScore(),
                    score
            ));
        }

        // Add candidates omitted by the model at the end,
        // preserving their original hybrid-search order.
        for (int i = 0; i < candidates.size(); i++) {

            if (!processedIndexes.contains(i)) {

                HybridSearchResult candidate = candidates.get(i);

                results.add(new RerankedSearchResult(
                        candidate.chunkId(),
                        candidate.documentId(),
                        candidate.filename(),
                        candidate.content(),
                        candidate.semanticSimilarity(),
                        candidate.keywordRank(),
                        candidate.fusionScore(),
                        0.0
                ));
            }
        }

        return results.stream()
                .limit(topK)
                .toList();
    }

    private String cleanResponse(String response) {

        String cleaned = response.trim();

        // Remove Qwen thinking blocks, if present.
        cleaned = cleaned.replaceAll(
                "(?s)<think>.*?</think>",
                ""
        ).trim();

        // Remove Markdown JSON fences.
        cleaned = cleaned.replaceAll(
                "(?s)^```(?:json)?\\s*",
                ""
        );

        cleaned = cleaned.replaceAll(
                "(?s)\\s*```$",
                ""
        );

        // Extract JSON if the model adds surrounding text.
        Matcher matcher = Pattern.compile(
                "(?s)\\{.*\\}"
        ).matcher(cleaned);

        if (matcher.find()) {
            return matcher.group();
        }

        return cleaned;
    }

    private List<RerankedSearchResult> fallbackRanking(
            List<HybridSearchResult> candidates,
            int topK
    ) {
        return candidates.stream()
                .limit(topK)
                .map(candidate -> new RerankedSearchResult(
                        candidate.chunkId(),
                        candidate.documentId(),
                        candidate.filename(),
                        candidate.content(),
                        candidate.semanticSimilarity(),
                        candidate.keywordRank(),
                        candidate.fusionScore(),
                        0.0
                ))
                .toList();
    }
}
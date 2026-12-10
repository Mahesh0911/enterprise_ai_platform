
package com.enterprise.ai.knowledge.repository;

import com.enterprise.ai.ai.dto.KeywordSearchResult;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import java.util.Map;
import java.util.List;
import java.util.UUID;

import com.enterprise.ai.ai.dto.SemanticSearchResult;


@Repository
public class DocumentEmbeddingRepository {

    private final JdbcTemplate jdbcTemplate;

    public DocumentEmbeddingRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public void updateEmbeddings(Map<UUID, float[]> embeddings) {

        String sql = """
            UPDATE document_chunks
            SET embedding = CAST(? AS vector)
            WHERE id = ?
            """;

        jdbcTemplate.batchUpdate(
                sql,
                embeddings.entrySet(),
                embeddings.size(),
                (ps, entry) -> {
                    ps.setString(1, toVectorString(entry.getValue()));
                    ps.setObject(2, entry.getKey());
                }
        );
    }

    private String toVectorString(float[] vector) {

        if (vector == null || vector.length == 0) {
            throw new IllegalArgumentException(
                    "Embedding vector cannot be empty"
            );
        }

        StringBuilder result = new StringBuilder("[");

        for (int i = 0; i < vector.length; i++) {
            if (!Float.isFinite(vector[i])) {
                throw new IllegalArgumentException(
                        "Embedding contains a non-finite value"
                );
            }

            if (i > 0) {
                result.append(",");
            }

            result.append(vector[i]);
        }

        result.append("]");
        return result.toString();
    }

    public List<SemanticSearchResult> searchSimilarChunks(
            float[] queryEmbedding,
            UUID userId,
            int limit) {

        String vectorValue = toVectorString(queryEmbedding);

        String sql = """
            SELECT
                dc.id AS chunk_id,
                dc.document_id,
                d.original_filename,
                dc.content,
                1 - (dc.embedding <=> CAST(? AS vector)) AS similarity
            FROM document_chunks dc
            JOIN documents d ON d.id = dc.document_id
            WHERE d.uploaded_by = ?
              AND dc.embedding IS NOT NULL
            ORDER BY dc.embedding <=> CAST(? AS vector)
            LIMIT ?
            """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new SemanticSearchResult(
                        rs.getObject("chunk_id", UUID.class),
                        rs.getObject("document_id", UUID.class),
                        rs.getString("original_filename"),
                        rs.getString("content"),
                        rs.getDouble("similarity")
                ),
                vectorValue,
                userId,
                vectorValue,
                limit
        );
    }

    public List<KeywordSearchResult> searchKeywordChunks(
            String query,
            UUID userId,
            int limit
    ) {
        String sql = """
        SELECT
            dc.id AS chunk_id,
            dc.document_id,
            d.original_filename,
            dc.content,
            ts_rank_cd(
                dc.search_vector,
                websearch_to_tsquery('english', ?)
            ) AS keyword_rank
        FROM document_chunks dc
        JOIN documents d ON d.id = dc.document_id
        WHERE d.uploaded_by = ?
          AND dc.search_vector @@
              websearch_to_tsquery('english', ?)
        ORDER BY keyword_rank DESC
        LIMIT ?
        """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new KeywordSearchResult(
                        rs.getObject("chunk_id", UUID.class),
                        rs.getObject("document_id", UUID.class),
                        rs.getString("original_filename"),
                        rs.getString("content"),
                        rs.getDouble("keyword_rank")
                ),
                query,
                userId,
                query,
                limit
        );
    }
}

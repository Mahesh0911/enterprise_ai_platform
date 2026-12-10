
-- Enable vector support
CREATE EXTENSION IF NOT EXISTS vector;

-- Store embeddings alongside document chunks
ALTER TABLE document_chunks
ADD COLUMN embedding vector(768);

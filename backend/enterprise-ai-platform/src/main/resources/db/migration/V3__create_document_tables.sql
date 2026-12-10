
CREATE TABLE documents (
    id UUID PRIMARY KEY,

    original_filename VARCHAR(255) NOT NULL,

    storage_path VARCHAR(1000) NOT NULL,

    content_type VARCHAR(150) NOT NULL,

    file_size BIGINT NOT NULL,

    status VARCHAR(30) NOT NULL,

    extracted_text TEXT,

    error_message TEXT,

    uploaded_by UUID NOT NULL,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_documents_user
        FOREIGN KEY (uploaded_by)
        REFERENCES app_users(id)
);

CREATE INDEX idx_documents_uploaded_by
ON documents(uploaded_by);

CREATE INDEX idx_documents_status
ON documents(status);


CREATE TABLE document_chunks (
    id UUID PRIMARY KEY,

    document_id UUID NOT NULL,

    chunk_index INTEGER NOT NULL,

    content TEXT NOT NULL,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_document_chunks_document
        FOREIGN KEY (document_id)
        REFERENCES documents(id)
        ON DELETE CASCADE,

    CONSTRAINT uk_document_chunk
        UNIQUE(document_id, chunk_index)
);

CREATE INDEX idx_document_chunks_document
ON document_chunks(document_id);

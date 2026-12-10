ALTER TABLE documents
ADD COLUMN indexing_status VARCHAR(20)
NOT NULL DEFAULT 'PENDING';

ALTER TABLE documents
ADD CONSTRAINT chk_document_indexing_status
CHECK (
    indexing_status IN (
        'PENDING',
        'PROCESSING',
        'COMPLETED',
        'FAILED'
    )
);


CREATE TABLE conversations (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES app_users(id),
    title VARCHAR(200) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE chat_messages (
    id UUID PRIMARY KEY,
    conversation_id UUID NOT NULL
        REFERENCES conversations(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_chat_message_role
        CHECK (role IN ('USER', 'ASSISTANT'))
);

CREATE TABLE chat_message_sources (
    id UUID PRIMARY KEY,
    message_id UUID NOT NULL
        REFERENCES chat_messages(id) ON DELETE CASCADE,
    document_id UUID NOT NULL
        REFERENCES documents(id) ON DELETE CASCADE,
    chunk_id UUID REFERENCES document_chunks(id) ON DELETE SET NULL,
    filename VARCHAR(500) NOT NULL,
    similarity DOUBLE PRECISION NOT NULL
);

CREATE INDEX idx_conversations_user_updated
    ON conversations(user_id, updated_at DESC);

CREATE INDEX idx_chat_messages_conversation
    ON chat_messages(conversation_id, created_at);

CREATE INDEX idx_chat_sources_message
    ON chat_message_sources(message_id);

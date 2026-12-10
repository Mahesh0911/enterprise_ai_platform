
package com.enterprise.ai.chat.service;

import com.enterprise.ai.ai.dto.ChatRequest;
import com.enterprise.ai.ai.dto.ChatResponse;
import com.enterprise.ai.ai.service.RagService;
import com.enterprise.ai.chat.dto.*;
import com.enterprise.ai.chat.entity.*;
import com.enterprise.ai.chat.repository.*;
import com.enterprise.ai.user.entity.AppUser;
import com.enterprise.ai.user.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class ConversationService {

    private final ConversationRepository conversationRepository;
    private final ChatMessageRepository messageRepository;
    private final ChatMessageSourceRepository sourceRepository;
    private final UserRepository userRepository;
    private final RagService ragService;

    public ConversationService(
            ConversationRepository conversationRepository,
            ChatMessageRepository messageRepository,
            ChatMessageSourceRepository sourceRepository,
            UserRepository userRepository,
            RagService ragService) {

        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.sourceRepository = sourceRepository;
        this.userRepository = userRepository;
        this.ragService = ragService;
    }

    private AppUser getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));
    }

    private Conversation getOwnedConversation(
            UUID conversationId, UUID userId) {

        return conversationRepository
                .findByIdAndUserId(conversationId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Conversation not found"));
    }

    @Transactional
    public ConversationResponse create(
            String email, CreateConversationRequest request) {

        AppUser user = getUser(email);

        Conversation conversation = new Conversation();
        conversation.setUserId(user.getId());

        String title = request == null ? null : request.title();

        conversation.setTitle(
                title == null || title.isBlank()
                        ? "New conversation"
                        : title.trim()
        );

        conversation.setUpdatedAt(Instant.now());

        Conversation saved = conversationRepository.save(conversation);

        return toConversationResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ConversationResponse> list(String email) {

        AppUser user = getUser(email);

        return conversationRepository
                .findByUserIdOrderByUpdatedAtDesc(user.getId())
                .stream()
                .map(this::toConversationResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ConversationDetailResponse get(
            String email, UUID conversationId) {

        AppUser user = getUser(email);

        Conversation conversation =
                getOwnedConversation(conversationId, user.getId());

        List<ChatMessageResponse> messages =
                messageRepository
                        .findByConversationIdOrderByCreatedAtAsc(
                                conversationId)
                        .stream()
                        .map(this::toMessageResponse)
                        .toList();

        return new ConversationDetailResponse(
                conversation.getId(),
                conversation.getTitle(),
                messages
        );
    }

    @Transactional
    public ChatMessageResponse sendMessage(
            String email,
            UUID conversationId,
            ChatRequest request) {

        AppUser user = getUser(email);

        Conversation conversation =
                getOwnedConversation(conversationId, user.getId());

        if (request.question() == null
                || request.question().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Question cannot be empty");
        }

        // Persist the user's question.
        ChatMessage userMessage = new ChatMessage();
        userMessage.setConversationId(conversationId);
        userMessage.setRole(ChatMessage.Role.USER);
        userMessage.setContent(request.question().trim());

        messageRepository.save(userMessage);

        // Generate the answer using existing RAG implementation.
        ChatResponse ragResponse =
                ragService.ask(email, request);

        ChatMessage assistantMessage = new ChatMessage();
        assistantMessage.setConversationId(conversationId);
        assistantMessage.setRole(ChatMessage.Role.ASSISTANT);
        assistantMessage.setContent(ragResponse.answer());

        ChatMessage savedAssistant =
                messageRepository.save(assistantMessage);

        // Persist the document source references.
        if (ragResponse.sources() != null) {
            for (var source : ragResponse.sources()) {

                ChatMessageSource entity =
                        new ChatMessageSource();

                entity.setMessageId(savedAssistant.getId());
                entity.setDocumentId(source.documentId());
                entity.setChunkId(source.chunkId());
                entity.setFilename(source.filename());
                entity.setSimilarity(source.similarity());
                entity.setSourceContent(source.content());
                sourceRepository.save(entity);
            }
        }

        // Generate title from the first question.
        if ("New conversation".equals(conversation.getTitle())) {
            String title = request.question().trim();

            conversation.setTitle(
                    title.length() > 60
                            ? title.substring(0, 57) + "..."
                            : title
            );
        }

        conversation.setUpdatedAt(Instant.now());
        conversationRepository.save(conversation);

        return toMessageResponse(savedAssistant);
    }

    @Transactional
    public void delete(String email, UUID conversationId) {

        AppUser user = getUser(email);

        Conversation conversation =
                getOwnedConversation(conversationId, user.getId());

        conversationRepository.delete(conversation);
    }

    private ConversationResponse toConversationResponse(
            Conversation conversation) {

        return new ConversationResponse(
                conversation.getId(),
                conversation.getTitle(),
                conversation.getCreatedAt(),
                conversation.getUpdatedAt()
        );
    }

    private ChatMessageResponse toMessageResponse(
            ChatMessage message) {

        List<ChatSourceResponse> sources =
                sourceRepository.findByMessageId(message.getId())
                        .stream()
                        .map(source -> new ChatSourceResponse(
                                source.getDocumentId(),
                                source.getChunkId(),
                                source.getFilename(),
                                source.getSourceContent(),
                                source.getSimilarity()
                        ))
                        .toList();

        return new ChatMessageResponse(
                message.getId(),
                message.getRole().name(),
                message.getContent(),
                message.getCreatedAt(),
                sources
        );
    }
}

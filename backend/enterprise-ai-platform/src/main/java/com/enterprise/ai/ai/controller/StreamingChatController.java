package com.enterprise.ai.ai.controller;

import com.enterprise.ai.ai.dto.ChatRequest;
import com.enterprise.ai.ai.service.StreamingRagService;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.context.request.async.AsyncRequestNotUsableException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;

@RestController
@RequestMapping("/api/v1/ai/conversations")
public class StreamingChatController {

    private static final Logger log =
            LoggerFactory.getLogger(StreamingChatController.class);

    private final StreamingRagService streamingRagService;
    private final ObjectMapper objectMapper;

    public StreamingChatController(
            StreamingRagService streamingRagService
    ) {
        this.streamingRagService = streamingRagService;
        this.objectMapper = new ObjectMapper();
    }

    @PostMapping(
            value = "/{id}/messages/stream",
            produces = MediaType.TEXT_EVENT_STREAM_VALUE
    )
    public SseEmitter streamMessage(
            @PathVariable UUID id,
            @Valid @RequestBody ChatRequest request,
            Authentication authentication
    ) {

        SseEmitter emitter = new SseEmitter(300_000L);

        AtomicBoolean connectionClosed = new AtomicBoolean(false);

        emitter.onCompletion(() -> connectionClosed.set(true));
        emitter.onTimeout(() -> connectionClosed.set(true));
        emitter.onError(error -> connectionClosed.set(true));

        streamingRagService.streamAnswer(
                authentication.getName(),
                id,
                request,

                // Token event
                token -> sendEvent(
                        emitter,
                        connectionClosed,
                        "token",
                        token
                ),

                // Sources event
                sources -> sendEvent(
                        emitter,
                        connectionClosed,
                        "sources",
                        sources
                ),

                // Completion event
                answer -> {
                    if (sendEvent(
                            emitter,
                            connectionClosed,
                            "complete",
                            "done"
                    )) {
                        try {
                            emitter.complete();
                        } catch (IllegalStateException ignored) {
                            connectionClosed.set(true);
                        }
                    }
                },

                // Error event
                error -> {
                    log.error("Streaming failed", error);

                    if (sendEvent(
                            emitter,
                            connectionClosed,
                            "error",
                            "Unable to generate response"
                    )) {
                        try {
                            emitter.complete();
                        } catch (IllegalStateException ignored) {
                            connectionClosed.set(true);
                        }
                    }
                }
        );

        return emitter;
    }

    private boolean sendEvent(
            SseEmitter emitter,
            AtomicBoolean connectionClosed,
            String eventName,
            Object data
    ) {

        if (connectionClosed.get()) {
            return false;
        }

        try {
            String jsonData = objectMapper.writeValueAsString(data);

            emitter.send(
                    SseEmitter.event()
                            .name(eventName)
                            .data(jsonData, MediaType.TEXT_PLAIN)
            );

            return true;

        } catch (Exception exception) {
            connectionClosed.set(true);

            log.warn(
                    "SSE connection closed: {}",
                    exception.getMessage()
            );

            return false;
        }
    }
}
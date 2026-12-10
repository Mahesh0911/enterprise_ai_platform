package com.enterprise.ai.user.dto;

public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresIn
) {}
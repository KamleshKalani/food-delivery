package com.fooddelivery.auth.dto;

import com.fooddelivery.user.dto.UserResponse;

public record AuthResponse(
        String token,
        String tokenType,
        long expiresInMs,
        UserResponse user
) {
}

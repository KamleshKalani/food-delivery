package com.fooddelivery.security;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties(prefix = "jwt")
public record JwtProperties(
        @NotBlank @Size(min = 32, message = "jwt.secret must be at least 32 characters") String secret,
        @Positive long expirationMs
) {
    /** The example value in .env.example is public, so a token signed with it could be forged by anyone. */
    @AssertTrue(message = "jwt.secret is still the placeholder from .env.example. Generate one, e.g. openssl rand -base64 48")
    public boolean isNotPlaceholder() {
        return secret == null || !secret.toLowerCase().contains("change-me");
    }
}

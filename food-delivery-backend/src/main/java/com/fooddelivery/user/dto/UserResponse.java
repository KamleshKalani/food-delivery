package com.fooddelivery.user.dto;

import com.fooddelivery.user.Role;
import com.fooddelivery.user.User;

import java.time.Instant;

public record UserResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        Role role,
        boolean enabled,
        Instant createdAt
) {
    public static UserResponse from(User u) {
        return new UserResponse(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(),
                u.getRole(), u.isEnabled(), u.getCreatedAt());
    }
}

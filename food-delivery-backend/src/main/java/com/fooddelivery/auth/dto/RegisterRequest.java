package com.fooddelivery.auth.dto;

import com.fooddelivery.user.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank @Size(max = 100) String fullName,
        @NotBlank @Email @Size(max = 150) String email,
        @NotBlank @Size(min = 8, max = 72, message = "Password must be 8 to 72 characters") String password,
        @Pattern(regexp = "^[0-9+\\- ]{7,20}$", message = "Invalid phone number") String phone,
        @NotNull(message = "Role is required (CUSTOMER or RESTAURANT_OWNER)") Role role
) {
}

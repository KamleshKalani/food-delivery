package com.fooddelivery.review.dto;

import com.fooddelivery.review.Review;

import java.time.Instant;

/** Public review. Only the first name and last initial are shown, e.g. "Ali K.". */
public record ReviewResponse(Long id, int rating, String comment, String customerName, Instant createdAt) {

    public static ReviewResponse from(Review r) {
        return new ReviewResponse(r.getId(), r.getRating(), r.getComment(),
                shortName(r.getCustomer().getFullName()), r.getCreatedAt());
    }

    static String shortName(String fullName) {
        if (fullName == null || fullName.isBlank()) {
            return "Customer";
        }
        String[] parts = fullName.trim().split("\\s+");
        return parts.length == 1 ? parts[0] : parts[0] + " " + Character.toUpperCase(parts[parts.length - 1].charAt(0)) + ".";
    }
}

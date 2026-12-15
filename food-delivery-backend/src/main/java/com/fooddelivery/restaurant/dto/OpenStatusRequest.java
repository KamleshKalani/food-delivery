package com.fooddelivery.restaurant.dto;

import jakarta.validation.constraints.NotNull;

public record OpenStatusRequest(@NotNull Boolean open) {
}

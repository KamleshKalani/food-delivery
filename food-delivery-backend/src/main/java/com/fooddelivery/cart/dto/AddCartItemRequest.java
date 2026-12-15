package com.fooddelivery.cart.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record AddCartItemRequest(
        @NotNull Long foodId,
        @Min(1) @Max(CartLimits.MAX_QUANTITY) int quantity
) {
}

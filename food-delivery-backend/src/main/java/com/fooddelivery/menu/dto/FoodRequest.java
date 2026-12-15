package com.fooddelivery.menu.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record FoodRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 1000) String description,
        @NotNull @DecimalMin(value = "0.01") @DecimalMax(value = "99999999.99") @Digits(integer = 8, fraction = 2)
        BigDecimal price,
        @Size(max = 255) String imageUrl,
        Boolean vegetarian,
        Boolean available,
        Long categoryId
) {
}

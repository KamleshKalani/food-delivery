package com.fooddelivery.restaurant.dto;

import com.fooddelivery.common.AddressDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/** Delivery settings are optional; missing values fall back to 30 minutes, free delivery and no minimum. */
public record RestaurantRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 1000) String description,
        @Size(max = 60) String cuisineType,
        @Pattern(regexp = "^[0-9+\\- ]{7,20}$", message = "Invalid phone number") String phone,
        @Size(max = 255) String imageUrl,
        @NotNull @Valid AddressDto address,
        @Min(value = 10, message = "Delivery time must be at least 10 minutes")
        @Max(value = 180, message = "Delivery time must be at most 180 minutes") Integer deliveryMinutes,
        @DecimalMin(value = "0.00", message = "Delivery fee cannot be negative")
        @DecimalMax(value = "2000.00", message = "Delivery fee must be at most 2000")
        @Digits(integer = 8, fraction = 2) BigDecimal deliveryFee,
        @DecimalMin(value = "0.00", message = "Minimum order cannot be negative")
        @DecimalMax(value = "50000.00", message = "Minimum order must be at most 50000")
        @Digits(integer = 8, fraction = 2) BigDecimal minimumOrder
) {
}

package com.fooddelivery.restaurant.dto;

import com.fooddelivery.common.AddressDto;
import com.fooddelivery.restaurant.Restaurant;

import java.math.BigDecimal;

public record RestaurantResponse(
        Long id,
        Long ownerId,
        String name,
        String description,
        String cuisineType,
        String phone,
        String imageUrl,
        AddressDto address,
        boolean open,
        int deliveryMinutes,
        BigDecimal deliveryFee,
        BigDecimal minimumOrder,
        /** Null until the first review, so the UI can say "New" instead of showing 0 stars. */
        Double averageRating,
        int ratingCount
) {
    public static RestaurantResponse from(Restaurant r) {
        return new RestaurantResponse(r.getId(), r.getOwner().getId(), r.getName(), r.getDescription(),
                r.getCuisineType(), r.getPhone(), r.getImageUrl(), AddressDto.from(r.getAddress()), r.isOpen(),
                r.getDeliveryMinutes(), r.getDeliveryFee(), r.getMinimumOrder(),
                r.getRatingCount() == 0 ? null : r.getRatingAverage(), r.getRatingCount());
    }
}

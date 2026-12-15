package com.fooddelivery.menu.dto;

import com.fooddelivery.menu.Category;
import com.fooddelivery.menu.Food;

import java.math.BigDecimal;

public record FoodResponse(
        Long id,
        Long restaurantId,
        Long categoryId,
        String categoryName,
        String name,
        String description,
        BigDecimal price,
        String imageUrl,
        boolean vegetarian,
        boolean available
) {
    public static FoodResponse from(Food f) {
        Category c = f.getCategory();
        return new FoodResponse(f.getId(), f.getRestaurant().getId(),
                c == null ? null : c.getId(), c == null ? null : c.getName(),
                f.getName(), f.getDescription(), f.getPrice(), f.getImageUrl(),
                f.isVegetarian(), f.isAvailable());
    }
}

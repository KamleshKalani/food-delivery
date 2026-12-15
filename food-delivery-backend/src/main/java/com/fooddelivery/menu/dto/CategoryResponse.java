package com.fooddelivery.menu.dto;

import com.fooddelivery.menu.Category;

public record CategoryResponse(Long id, Long restaurantId, String name) {
    public static CategoryResponse from(Category c) {
        return new CategoryResponse(c.getId(), c.getRestaurant().getId(), c.getName());
    }
}

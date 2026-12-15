package com.fooddelivery.menu.dto;

import com.fooddelivery.restaurant.dto.RestaurantResponse;

import java.util.List;

/** A restaurant's public menu: available dishes grouped by category. */
public record MenuResponse(RestaurantResponse restaurant, List<Section> sections) {

    /** categoryId is null for the "Other" section (dishes without a category). */
    public record Section(Long categoryId, String name, List<FoodResponse> foods) {
    }
}

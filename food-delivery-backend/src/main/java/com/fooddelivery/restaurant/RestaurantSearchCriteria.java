package com.fooddelivery.restaurant;

import java.util.List;

/** Filters for the restaurant search page. Every field is optional. */
public record RestaurantSearchCriteria(String q, List<String> cuisines, String city, boolean openNow) {

    public RestaurantSearchCriteria {
        cuisines = cuisines == null ? List.of() : List.copyOf(cuisines);
    }
}

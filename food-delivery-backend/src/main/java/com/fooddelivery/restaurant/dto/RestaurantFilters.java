package com.fooddelivery.restaurant.dto;

import java.util.List;

/**
 * Options for the filter panel, each with the number of restaurants it would show,
 * plus two facts for the page banner.
 *
 * @param freeDelivery           restaurants that charge no delivery fee
 * @param fastestDeliveryMinutes shortest delivery estimate among open restaurants, or null when none is open
 */
public record RestaurantFilters(List<Option> cuisines, List<Option> cities, long openNow, long total,
                                long freeDelivery, Integer fastestDeliveryMinutes) {

    public record Option(String name, long count) {
    }
}

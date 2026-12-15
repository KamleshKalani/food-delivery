package com.fooddelivery.restaurant;

import com.fooddelivery.common.exception.BadRequestException;
import org.springframework.data.domain.Sort;
import org.springframework.util.StringUtils;

import java.util.Arrays;
import java.util.Locale;

/** Sort options for the restaurant list. The query parameter is the lower-case name, e.g. {@code sort=name} or {@code sort=delivery_time}. */
public enum RestaurantSort {
    /** Open restaurants first, then A–Z. */
    RECOMMENDED(Sort.by(Sort.Order.desc("open"), Sort.Order.asc("name"), Sort.Order.asc("id"))),
    NAME(Sort.by(Sort.Order.asc("name"), Sort.Order.asc("id"))),
    /** Best average first; more reviews break ties. Restaurants without reviews come last. */
    RATING(Sort.by(Sort.Order.desc("ratingAverage"), Sort.Order.desc("ratingCount"), Sort.Order.asc("name"), Sort.Order.asc("id"))),
    /** Shortest delivery estimate first. */
    DELIVERY_TIME(Sort.by(Sort.Order.asc("deliveryMinutes"), Sort.Order.asc("name"), Sort.Order.asc("id")));

    private final Sort sort;

    RestaurantSort(Sort sort) {
        this.sort = sort;
    }

    public Sort toSort() {
        return sort;
    }

    public static RestaurantSort fromParam(String value) {
        if (!StringUtils.hasText(value)) {
            return RECOMMENDED;
        }
        String wanted = value.trim().replace('-', '_').toUpperCase(Locale.ROOT);
        return Arrays.stream(values())
                .filter(s -> s.name().equals(wanted))
                .findFirst()
                .orElseThrow(() -> new BadRequestException(
                        "Unknown sort '" + value + "'. Use recommended, name, rating or delivery_time."));
    }
}

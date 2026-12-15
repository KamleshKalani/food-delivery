package com.fooddelivery.restaurant;

import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Locale;

/**
 * Building blocks for the restaurant search. Each method returns null when its filter is not used,
 * and {@link #matching} combines the ones that are. Cuisine and city are free text typed by owners,
 * so they are compared trimmed and case-insensitively.
 */
final class RestaurantSpecifications {

    private RestaurantSpecifications() {
    }

    static Specification<Restaurant> matching(RestaurantSearchCriteria c) {
        List<Specification<Restaurant>> specs = new ArrayList<>();
        addIfPresent(specs, textContains(c.q()));
        addIfPresent(specs, cuisineIn(c.cuisines()));
        addIfPresent(specs, cityIs(c.city()));
        addIfPresent(specs, c.openNow() ? openOnly() : null);
        return Specification.allOf(specs);
    }

    static Specification<Restaurant> textContains(String q) {
        if (!StringUtils.hasText(q)) {
            return null;
        }
        String pattern = "%" + escapeLike(q.trim().toLowerCase(Locale.ROOT)) + "%";
        return (root, query, cb) -> cb.or(
                cb.like(cb.lower(root.get("name")), pattern, '\\'),
                cb.like(cb.lower(root.get("cuisineType")), pattern, '\\'),
                cb.like(cb.lower(root.get("address").get("city")), pattern, '\\'));
    }

    static Specification<Restaurant> cuisineIn(Collection<String> cuisines) {
        List<String> values = normalise(cuisines);
        if (values.isEmpty()) {
            return null;
        }
        return (root, query, cb) -> cb.lower(cb.trim(root.get("cuisineType"))).in(values);
    }

    static Specification<Restaurant> cityIs(String city) {
        if (!StringUtils.hasText(city)) {
            return null;
        }
        String value = city.trim().toLowerCase(Locale.ROOT);
        return (root, query, cb) -> cb.equal(cb.lower(cb.trim(root.get("address").get("city"))), value);
    }

    static Specification<Restaurant> openOnly() {
        return (root, query, cb) -> cb.isTrue(root.get("open"));
    }

    private static List<String> normalise(Collection<String> values) {
        if (values == null) {
            return List.of();
        }
        return values.stream()
                .filter(StringUtils::hasText)
                .map(v -> v.trim().toLowerCase(Locale.ROOT))
                .distinct()
                .toList();
    }

    /** So a search for "50%" matches the text "50%" instead of acting as a wildcard. */
    private static String escapeLike(String text) {
        return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    private static void addIfPresent(List<Specification<Restaurant>> specs, Specification<Restaurant> spec) {
        if (spec != null) {
            specs.add(spec);
        }
    }
}

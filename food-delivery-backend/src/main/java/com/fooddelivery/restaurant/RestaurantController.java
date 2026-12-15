package com.fooddelivery.restaurant;

import com.fooddelivery.common.PageResponse;
import com.fooddelivery.restaurant.dto.RestaurantFilters;
import com.fooddelivery.restaurant.dto.RestaurantResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Public: anyone can browse restaurants. The menu endpoint lives in MenuController. */
@RestController
@RequestMapping("/api/restaurants")
@RequiredArgsConstructor
public class RestaurantController {

    private final RestaurantService restaurantService;

    @GetMapping
    public List<RestaurantResponse> list(@RequestParam(required = false) String q) {
        return restaurantService.search(q);
    }

    /**
     * Restaurants page: optional search text, one or more cuisines ({@code cuisine=BBQ&cuisine=Cafe}),
     * city and open-now filters, a sort ({@code recommended} or {@code name}) and paging.
     */
    @GetMapping("/search")
    public PageResponse<RestaurantResponse> search(@RequestParam(required = false) String q,
                                                   @RequestParam(name = "cuisine", required = false) List<String> cuisines,
                                                   @RequestParam(required = false) String city,
                                                   @RequestParam(defaultValue = "false") boolean openNow,
                                                   @RequestParam(required = false) String sort,
                                                   @RequestParam(defaultValue = "0") int page,
                                                   @RequestParam(defaultValue = "" + RestaurantService.DEFAULT_PAGE_SIZE) int size) {
        return restaurantService.searchPage(new RestaurantSearchCriteria(q, cuisines, city, openNow),
                RestaurantSort.fromParam(sort), page, size);
    }

    /** Cuisines and cities with counts, for the filter panel. */
    @GetMapping("/filters")
    public RestaurantFilters filters() {
        return restaurantService.filters();
    }

    @GetMapping("/{id}")
    public RestaurantResponse get(@PathVariable Long id) {
        return restaurantService.get(id);
    }
}

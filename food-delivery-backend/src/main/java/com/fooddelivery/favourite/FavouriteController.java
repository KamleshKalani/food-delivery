package com.fooddelivery.favourite;

import com.fooddelivery.restaurant.dto.RestaurantResponse;
import com.fooddelivery.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** CUSTOMER only (SecurityConfig: /api/favourites/**). PUT and DELETE are idempotent. */
@RestController
@RequestMapping("/api/favourites")
@RequiredArgsConstructor
public class FavouriteController {

    private final FavouriteService favouriteService;

    @GetMapping
    public List<RestaurantResponse> list(@AuthenticationPrincipal UserPrincipal me) {
        return favouriteService.list(me.id());
    }

    /** Just the ids, so restaurant lists can show which hearts are filled. */
    @GetMapping("/ids")
    public List<Long> ids(@AuthenticationPrincipal UserPrincipal me) {
        return favouriteService.ids(me.id());
    }

    @PutMapping("/{restaurantId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void add(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long restaurantId) {
        favouriteService.add(me.id(), restaurantId);
    }

    @DeleteMapping("/{restaurantId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long restaurantId) {
        favouriteService.remove(me.id(), restaurantId);
    }
}

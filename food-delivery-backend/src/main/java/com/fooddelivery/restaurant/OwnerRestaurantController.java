package com.fooddelivery.restaurant;

import com.fooddelivery.restaurant.dto.OpenStatusRequest;
import com.fooddelivery.restaurant.dto.RestaurantRequest;
import com.fooddelivery.restaurant.dto.RestaurantResponse;
import com.fooddelivery.security.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** RESTAURANT_OWNER only (SecurityConfig: /api/owner/**). */
@RestController
@RequestMapping("/api/owner/restaurants")
@RequiredArgsConstructor
public class OwnerRestaurantController {

    private final RestaurantService restaurantService;

    @GetMapping
    public List<RestaurantResponse> myRestaurants(@AuthenticationPrincipal UserPrincipal me) {
        return restaurantService.listOwned(me.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RestaurantResponse create(@AuthenticationPrincipal UserPrincipal me,
                                     @Valid @RequestBody RestaurantRequest request) {
        return restaurantService.create(me.id(), request);
    }

    @PutMapping("/{id}")
    public RestaurantResponse update(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long id,
                                     @Valid @RequestBody RestaurantRequest request) {
        return restaurantService.update(id, me.id(), request);
    }

    @PatchMapping("/{id}/open")
    public RestaurantResponse setOpen(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long id,
                                      @Valid @RequestBody OpenStatusRequest request) {
        return restaurantService.setOpen(id, me.id(), request.open());
    }
}

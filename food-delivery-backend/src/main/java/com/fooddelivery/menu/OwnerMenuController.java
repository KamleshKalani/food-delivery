package com.fooddelivery.menu;

import com.fooddelivery.menu.dto.AvailabilityRequest;
import com.fooddelivery.menu.dto.CategoryRequest;
import com.fooddelivery.menu.dto.CategoryResponse;
import com.fooddelivery.menu.dto.FoodRequest;
import com.fooddelivery.menu.dto.FoodResponse;
import com.fooddelivery.security.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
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

/** RESTAURANT_OWNER only (SecurityConfig: /api/owner/**). Ownership is checked in MenuService. */
@RestController
@RequestMapping("/api/owner")
@RequiredArgsConstructor
public class OwnerMenuController {

    private final MenuService menuService;

    // ----- categories -----

    @GetMapping("/restaurants/{restaurantId}/categories")
    public List<CategoryResponse> listCategories(@AuthenticationPrincipal UserPrincipal me,
                                                 @PathVariable Long restaurantId) {
        return menuService.listCategories(restaurantId, me.id());
    }

    @PostMapping("/restaurants/{restaurantId}/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryResponse createCategory(@AuthenticationPrincipal UserPrincipal me,
                                           @PathVariable Long restaurantId,
                                           @Valid @RequestBody CategoryRequest request) {
        return menuService.createCategory(restaurantId, me.id(), request);
    }

    @PutMapping("/categories/{categoryId}")
    public CategoryResponse updateCategory(@AuthenticationPrincipal UserPrincipal me,
                                           @PathVariable Long categoryId,
                                           @Valid @RequestBody CategoryRequest request) {
        return menuService.updateCategory(categoryId, me.id(), request);
    }

    @DeleteMapping("/categories/{categoryId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long categoryId) {
        menuService.deleteCategory(categoryId, me.id());
    }

    // ----- foods -----

    @GetMapping("/restaurants/{restaurantId}/foods")
    public List<FoodResponse> listFoods(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long restaurantId) {
        return menuService.listFoods(restaurantId, me.id());
    }

    @PostMapping("/restaurants/{restaurantId}/foods")
    @ResponseStatus(HttpStatus.CREATED)
    public FoodResponse createFood(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long restaurantId,
                                   @Valid @RequestBody FoodRequest request) {
        return menuService.createFood(restaurantId, me.id(), request);
    }

    @PutMapping("/foods/{foodId}")
    public FoodResponse updateFood(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long foodId,
                                   @Valid @RequestBody FoodRequest request) {
        return menuService.updateFood(foodId, me.id(), request);
    }

    @PatchMapping("/foods/{foodId}/availability")
    public FoodResponse setAvailability(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long foodId,
                                        @Valid @RequestBody AvailabilityRequest request) {
        return menuService.setAvailability(foodId, me.id(), request.available());
    }

    @DeleteMapping("/foods/{foodId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFood(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long foodId) {
        menuService.deleteFood(foodId, me.id());
    }
}

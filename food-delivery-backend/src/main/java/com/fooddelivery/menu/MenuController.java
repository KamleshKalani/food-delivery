package com.fooddelivery.menu;

import com.fooddelivery.menu.dto.MenuResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/** Public menu of a restaurant. */
@RestController
@RequiredArgsConstructor
public class MenuController {

    private final MenuService menuService;

    @GetMapping("/api/restaurants/{restaurantId}/menu")
    public MenuResponse menu(@PathVariable Long restaurantId) {
        return menuService.getMenu(restaurantId);
    }
}

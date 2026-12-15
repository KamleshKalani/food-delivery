package com.fooddelivery.order;

import com.fooddelivery.order.dto.OrderResponse;
import com.fooddelivery.order.dto.UpdateOrderStatusRequest;
import com.fooddelivery.security.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** RESTAURANT_OWNER only (SecurityConfig: /api/owner/**). */
@RestController
@RequestMapping("/api/owner")
@RequiredArgsConstructor
public class OwnerOrderController {

    private final OrderService orderService;

    @GetMapping("/restaurants/{restaurantId}/orders")
    public List<OrderResponse> restaurantOrders(@AuthenticationPrincipal UserPrincipal me,
                                                @PathVariable Long restaurantId) {
        return orderService.listForRestaurant(restaurantId, me.id());
    }

    @PatchMapping("/orders/{orderId}/status")
    public OrderResponse updateStatus(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long orderId,
                                      @Valid @RequestBody UpdateOrderStatusRequest request) {
        return orderService.updateStatus(orderId, me.id(), request.status());
    }
}

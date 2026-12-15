package com.fooddelivery.review;

import com.fooddelivery.common.PageResponse;
import com.fooddelivery.order.OrderService;
import com.fooddelivery.order.dto.OrderResponse;
import com.fooddelivery.review.dto.ReviewRequest;
import com.fooddelivery.review.dto.ReviewResponse;
import com.fooddelivery.security.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;
    private final OrderService orderService;

    /** CUSTOMER (SecurityConfig: /api/orders/**). Returns the order with its new review. */
    @PostMapping("/api/orders/{orderId}/review")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse rate(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long orderId,
                              @Valid @RequestBody ReviewRequest request) {
        reviewService.rate(orderId, me.id(), request);
        return orderService.getForCustomer(orderId, me.id());
    }

    /** Public, newest first. */
    @GetMapping("/api/restaurants/{restaurantId}/reviews")
    public PageResponse<ReviewResponse> forRestaurant(@PathVariable Long restaurantId,
                                                      @RequestParam(defaultValue = "0") int page,
                                                      @RequestParam(defaultValue = "" + ReviewService.DEFAULT_PAGE_SIZE) int size) {
        return reviewService.forRestaurant(restaurantId, page, size);
    }
}

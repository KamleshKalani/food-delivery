package com.fooddelivery.review;

import com.fooddelivery.common.PageResponse;
import com.fooddelivery.common.exception.BadRequestException;
import com.fooddelivery.common.exception.ConflictException;
import com.fooddelivery.common.exception.ResourceNotFoundException;
import com.fooddelivery.order.Order;
import com.fooddelivery.order.OrderRepository;
import com.fooddelivery.order.OrderStatus;
import com.fooddelivery.restaurant.Restaurant;
import com.fooddelivery.restaurant.RestaurantService;
import com.fooddelivery.review.dto.ReviewRequest;
import com.fooddelivery.review.dto.ReviewResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReviewService {

    public static final int DEFAULT_PAGE_SIZE = 5;
    public static final int MAX_PAGE_SIZE = 20;

    private final ReviewRepository reviewRepository;
    private final OrderRepository orderRepository;
    private final RestaurantService restaurantService;

    /**
     * A customer rates their own order once, after it is delivered.
     * The restaurant's average and count are recalculated from the reviews table.
     */
    @Transactional
    public void rate(Long orderId, Long customerId, ReviewRequest req) {
        Order order = orderRepository.findById(orderId)
                .filter(o -> o.getCustomer().getId().equals(customerId))
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        if (order.getStatus() != OrderStatus.DELIVERED) {
            throw new BadRequestException("You can rate an order after it is delivered");
        }
        if (reviewRepository.existsByOrderId(orderId)) {
            throw new ConflictException("You have already rated this order");
        }

        Review review = new Review();
        review.setOrder(order);
        review.setRestaurant(order.getRestaurant());
        review.setCustomer(order.getCustomer());
        review.setRating(req.rating());
        review.setComment(StringUtils.hasText(req.comment()) ? req.comment().trim() : null);
        try {
            reviewRepository.saveAndFlush(review);
        } catch (DataIntegrityViolationException e) {
            throw new ConflictException("You have already rated this order"); // two requests at the same time
        }
        refreshStats(order.getRestaurant());
    }

    /** Newest first. Paging values out of range are clamped. */
    public PageResponse<ReviewResponse> forRestaurant(Long restaurantId, int page, int size) {
        restaurantService.getOrThrow(restaurantId);
        int safeSize = size < 1 ? DEFAULT_PAGE_SIZE : Math.min(size, MAX_PAGE_SIZE);
        PageRequest pageable = PageRequest.of(Math.max(page, 0), safeSize,
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")));
        return PageResponse.of(reviewRepository.findByRestaurantId(restaurantId, pageable), ReviewResponse::from);
    }

    private void refreshStats(Restaurant restaurant) {
        List<Object[]> rows = reviewRepository.statsFor(restaurant.getId());
        Object[] row = rows.getFirst();
        double average = ((Number) row[0]).doubleValue();
        restaurant.setRatingAverage(Math.round(average * 10) / 10.0); // one decimal, e.g. 4.3
        restaurant.setRatingCount(((Number) row[1]).intValue());
    }
}

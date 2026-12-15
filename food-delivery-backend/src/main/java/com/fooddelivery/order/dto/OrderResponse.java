package com.fooddelivery.order.dto;

import com.fooddelivery.common.AddressDto;
import com.fooddelivery.order.Order;
import com.fooddelivery.order.OrderItem;
import com.fooddelivery.order.OrderStatus;
import com.fooddelivery.order.PaymentMethod;
import com.fooddelivery.order.PaymentStatus;
import com.fooddelivery.review.Review;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
        Long id,
        OrderStatus status,
        Long restaurantId,
        String restaurantName,
        String restaurantPhone,
        String restaurantImageUrl,
        Long customerId,
        String customerName,
        AddressDto deliveryAddress,
        List<Item> items,
        /** Food only. */
        BigDecimal subtotal,
        BigDecimal deliveryFee,
        /** Shortfall to the restaurant's minimum order; 0 when the minimum was reached. */
        BigDecimal smallOrderFee,
        /** subtotal + deliveryFee + smallOrderFee: what the customer pays. */
        BigDecimal totalAmount,
        Integer estimatedDeliveryMinutes,
        PaymentMethod paymentMethod,
        PaymentStatus paymentStatus,
        List<StatusStep> timeline,
        /** The customer's rating, or null. Only filled in for the customer's own order endpoints. */
        ReviewSummary review,
        /** True when the order is delivered and not rated yet. */
        boolean reviewable,
        Instant createdAt,
        Instant updatedAt
) {
    public record Item(Long foodId, String foodName, String imageUrl, BigDecimal unitPrice, int quantity, BigDecimal lineTotal) {
    }

    /** When the order reached a status. */
    public record StatusStep(OrderStatus status, Instant at) {
    }

    public record ReviewSummary(int rating, String comment, Instant createdAt) {
        static ReviewSummary of(Review r) {
            return r == null ? null : new ReviewSummary(r.getRating(), r.getComment(), r.getCreatedAt());
        }
    }

    /** For owners, admins and notifications: no review details. */
    public static OrderResponse from(Order o) {
        return from(o, null, false);
    }

    /** For the customer: includes their review and whether they can still rate the order. */
    public static OrderResponse forCustomer(Order o, Review review) {
        return from(o, review, o.getStatus() == OrderStatus.DELIVERED && review == null);
    }

    private static OrderResponse from(Order o, Review review, boolean reviewable) {
        List<Item> items = o.getItems().stream()
                .map(i -> new Item(i.getFood() == null ? null : i.getFood().getId(), i.getFoodName(), imageOf(i),
                        i.getUnitPrice(), i.getQuantity(),
                        i.getUnitPrice().multiply(BigDecimal.valueOf(i.getQuantity()))))
                .toList();
        return new OrderResponse(o.getId(), o.getStatus(),
                o.getRestaurant().getId(), o.getRestaurant().getName(),
                o.getRestaurant().getPhone(), o.getRestaurant().getImageUrl(),
                o.getCustomer().getId(), o.getCustomer().getFullName(),
                AddressDto.from(o.getDeliveryAddress()), items,
                o.getTotalAmount().subtract(o.getDeliveryFee()).subtract(o.getSmallOrderFee()), o.getDeliveryFee(),
                o.getSmallOrderFee(), o.getTotalAmount(),
                o.getEstimatedDeliveryMinutes(),
                o.getPaymentMethod(), o.getPaymentStatus(),
                timeline(o), ReviewSummary.of(review), reviewable, o.getCreatedAt(), o.getUpdatedAt());
    }

    /** The photo saved at checkout; orders from before that use the dish's current photo, if the dish still exists. */
    private static String imageOf(OrderItem i) {
        if (i.getFoodImageUrl() != null) {
            return i.getFoodImageUrl();
        }
        return i.getFood() == null ? null : i.getFood().getImageUrl();
    }

    /**
     * Orders placed before the history table existed have no rows.
     * For those we only know when the order was created, so the timeline starts and ends there.
     */
    private static List<StatusStep> timeline(Order o) {
        if (o.getStatusHistory().isEmpty()) {
            OrderStatus first = o.getStatus() == OrderStatus.PENDING_PAYMENT ? OrderStatus.PENDING_PAYMENT : OrderStatus.PLACED;
            return List.of(new StatusStep(first, o.getCreatedAt()));
        }
        return o.getStatusHistory().stream().map(c -> new StatusStep(c.getStatus(), c.getChangedAt())).toList();
    }
}

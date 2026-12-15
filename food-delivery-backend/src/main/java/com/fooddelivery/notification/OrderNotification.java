package com.fooddelivery.notification;

import com.fooddelivery.order.dto.OrderResponse;

/**
 * Message sent to /user/queue/orders.
 *
 * @param type    NEW_ORDER (restaurant: a new order arrived) or ORDER_UPDATED
 * @param message short text for a toast, or null when the change needs no toast
 */
public record OrderNotification(String type, String message, OrderResponse order) {

    public static final String NEW_ORDER = "NEW_ORDER";
    public static final String ORDER_UPDATED = "ORDER_UPDATED";
}

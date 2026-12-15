package com.fooddelivery.notification;

/**
 * Published by services when an order changes. Delivered over WebSocket only after the
 * database transaction commits (see OrderNotificationListener).
 *
 * @param notifyRestaurant false when the restaurant should not hear about it (e.g. unpaid card orders)
 */
public record OrderChangedEvent(Long orderId, Change change, boolean notifyRestaurant) {

    public enum Change {
        /** Order became visible to the restaurant: cash order placed, or card order paid. */
        PLACED,
        /** Restaurant moved the order to a new status (including cancel/reject). */
        STATUS_CHANGED,
        CANCELLED_BY_CUSTOMER,
        /** Card checkout session expired or failed. */
        PAYMENT_FAILED
    }
}

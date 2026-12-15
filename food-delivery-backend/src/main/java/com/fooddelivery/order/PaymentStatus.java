package com.fooddelivery.order;

/**
 * PENDING: not paid yet (cash orders stay PENDING until delivered).
 * PAID: card payment confirmed by Stripe, or cash collected on delivery.
 * FAILED: a card checkout session expired or failed. The customer can try again.
 * REFUNDED: a paid card order was cancelled and the money was returned.
 */
public enum PaymentStatus {
    PENDING,
    PAID,
    FAILED,
    REFUNDED
}

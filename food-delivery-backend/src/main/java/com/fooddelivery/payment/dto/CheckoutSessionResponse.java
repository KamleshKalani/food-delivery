package com.fooddelivery.payment.dto;

/** The Stripe-hosted page the browser should go to. */
public record CheckoutSessionResponse(String url) {
}

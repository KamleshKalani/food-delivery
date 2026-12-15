package com.fooddelivery.payment;

import com.fooddelivery.order.Order;

/**
 * Wraps the payment provider (Stripe) so business logic and tests do not depend on the SDK.
 * Amounts are in the currency's minor unit (paisa for PKR).
 */
public interface PaymentGateway {

    boolean isEnabled();

    CreatedSession createCheckoutSession(Order order, String currency, String successUrl, String cancelUrl);

    SessionDetails retrieveSession(String sessionId);

    void refund(String paymentIntentId);

    /** Closes an open checkout session so it can no longer be paid. */
    void expireSession(String sessionId);

    /** Verifies the webhook signature and returns the event type and the checkout session id it refers to. */
    WebhookEvent parseWebhook(String payload, String signatureHeader);

    record CreatedSession(String id, String url) {
    }

    /**
     * @param status        Stripe session status: open, complete or expired
     * @param paymentStatus Stripe payment status: paid, unpaid or no_payment_required
     */
    record SessionDetails(String id, String status, String paymentStatus, long amountTotal, String currency,
                          String paymentIntentId) {
        public boolean isPaid() {
            return "paid".equals(paymentStatus);
        }

        public boolean isExpired() {
            return "expired".equals(status);
        }
    }

    record WebhookEvent(String type, String sessionId) {
    }
}

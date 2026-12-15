package com.fooddelivery.payment;

import com.fooddelivery.common.exception.BadRequestException;
import com.fooddelivery.order.Order;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/** In-memory stand-in for Stripe. Tests decide what each session looks like. */
public class FakePaymentGateway implements PaymentGateway {

    public static final String VALID_SIGNATURE = "valid-test-signature";

    private final AtomicInteger counter = new AtomicInteger();
    private final Map<String, SessionDetails> sessions = new ConcurrentHashMap<>();
    public final List<String> refundedIntents = new ArrayList<>();
    public final List<String> expiredSessions = new ArrayList<>();
    public String lastSessionId;
    public String lastSuccessUrl;
    public String lastCancelUrl;

    @Override
    public boolean isEnabled() {
        return true;
    }

    @Override
    public CreatedSession createCheckoutSession(Order order, String currency, String successUrl, String cancelUrl) {
        String id = "cs_test_" + counter.incrementAndGet();
        long amount = StripePaymentGateway.toMinorUnits(order.getTotalAmount());
        sessions.put(id, new SessionDetails(id, "open", "unpaid", amount, currency, null));
        lastSessionId = id;
        lastSuccessUrl = successUrl;
        lastCancelUrl = cancelUrl;
        return new CreatedSession(id, "https://checkout.stripe.test/" + id);
    }

    @Override
    public SessionDetails retrieveSession(String sessionId) {
        return sessions.get(sessionId);
    }

    @Override
    public void refund(String paymentIntentId) {
        refundedIntents.add(paymentIntentId);
    }

    @Override
    public void expireSession(String sessionId) {
        expiredSessions.add(sessionId);
        markExpired(sessionId);
    }

    @Override
    public WebhookEvent parseWebhook(String payload, String signatureHeader) {
        if (!VALID_SIGNATURE.equals(signatureHeader)) {
            throw new BadRequestException("Invalid Stripe signature");
        }
        String[] parts = payload.split("\\|"); // test payload format: "<type>|<sessionId>"
        return new WebhookEvent(parts[0], parts[1]);
    }

    // ----- test helpers -----

    public void markPaid(String sessionId) {
        SessionDetails s = sessions.get(sessionId);
        sessions.put(sessionId, new SessionDetails(sessionId, "complete", "paid", s.amountTotal(), s.currency(),
                "pi_" + sessionId));
    }

    public void markPaidWithAmount(String sessionId, long amount) {
        SessionDetails s = sessions.get(sessionId);
        sessions.put(sessionId, new SessionDetails(sessionId, "complete", "paid", amount, s.currency(), "pi_" + sessionId));
    }

    public void markExpired(String sessionId) {
        SessionDetails s = sessions.get(sessionId);
        sessions.put(sessionId, new SessionDetails(sessionId, "expired", "unpaid", s.amountTotal(), s.currency(), null));
    }
}

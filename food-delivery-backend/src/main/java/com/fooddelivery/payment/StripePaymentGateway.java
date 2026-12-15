package com.fooddelivery.payment;

import com.fooddelivery.common.exception.BadRequestException;
import com.fooddelivery.order.Order;
import com.fooddelivery.order.OrderItem;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.exception.StripeException;
import com.stripe.model.Refund;
import com.stripe.model.checkout.Session;
import com.stripe.net.RequestOptions;
import com.stripe.net.Webhook;
import com.stripe.param.RefundCreateParams;
import com.stripe.param.checkout.SessionCreateParams;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Objects;

@Slf4j
@Component
public class StripePaymentGateway implements PaymentGateway {

    private final String secretKey;
    private final String webhookSecret;
    private final ObjectMapper objectMapper;

    public StripePaymentGateway(@Value("${stripe.secret-key:}") String secretKey,
                                @Value("${stripe.webhook-secret:}") String webhookSecret,
                                ObjectMapper objectMapper) {
        this.secretKey = secretKey;
        this.webhookSecret = webhookSecret;
        this.objectMapper = objectMapper;
        if (StringUtils.hasText(secretKey) && !secretKey.startsWith("sk_test_")) {
            log.warn("STRIPE_SECRET_KEY is not a test key. This project is meant to run in Stripe test mode.");
        }
    }

    @Override
    public boolean isEnabled() {
        return StringUtils.hasText(secretKey);
    }

    @Override
    public CreatedSession createCheckoutSession(Order order, String currency, String successUrl, String cancelUrl) {
        requireEnabled();
        SessionCreateParams.Builder params = SessionCreateParams.builder()
                .setMode(SessionCreateParams.Mode.PAYMENT)
                .setSuccessUrl(successUrl)
                .setCancelUrl(cancelUrl)
                .setClientReferenceId(String.valueOf(order.getId()))
                .putMetadata("orderId", String.valueOf(order.getId()))
                // Unpaid sessions expire after 30 minutes (Stripe's minimum).
                .setExpiresAt(Instant.now().plus(30, ChronoUnit.MINUTES).getEpochSecond());

        for (OrderItem item : order.getItems()) {
            params.addLineItem(SessionCreateParams.LineItem.builder()
                    .setQuantity((long) item.getQuantity())
                    .setPriceData(SessionCreateParams.LineItem.PriceData.builder()
                            .setCurrency(currency)
                            .setUnitAmount(toMinorUnits(item.getUnitPrice()))
                            .setProductData(SessionCreateParams.LineItem.PriceData.ProductData.builder()
                                    .setName(item.getFoodName())
                                    .build())
                            .build())
                    .build());
        }

        addFeeLine(params, currency, "Delivery fee", order.getDeliveryFee());
        addFeeLine(params, currency, "Small order fee", order.getSmallOrderFee());

        try {
            RequestOptions options = RequestOptions.builder().setApiKey(secretKey).build();
            Session session = Session.create(params.build(), options);
            return new CreatedSession(session.getId(), session.getUrl());
        } catch (StripeException e) {
            throw new PaymentException("Could not start card payment: " + e.getUserMessage(), e);
        }
    }

    @Override
    public SessionDetails retrieveSession(String sessionId) {
        requireEnabled();
        try {
            Session s = Session.retrieve(sessionId, RequestOptions.builder().setApiKey(secretKey).build());
            return new SessionDetails(s.getId(), s.getStatus(), s.getPaymentStatus(),
                    s.getAmountTotal() == null ? 0 : s.getAmountTotal(), s.getCurrency(), s.getPaymentIntent());
        } catch (StripeException e) {
            throw new PaymentException("Could not check the payment with Stripe", e);
        }
    }

    @Override
    public void refund(String paymentIntentId) {
        requireEnabled();
        try {
            Refund.create(RefundCreateParams.builder().setPaymentIntent(paymentIntentId).build(),
                    RequestOptions.builder().setApiKey(secretKey).build());
        } catch (StripeException e) {
            throw new PaymentException("Refund failed: " + e.getUserMessage(), e);
        }
    }

    @Override
    public void expireSession(String sessionId) {
        requireEnabled();
        RequestOptions options = RequestOptions.builder().setApiKey(secretKey).build();
        try {
            Session.retrieve(sessionId, options).expire(options);
        } catch (StripeException e) {
            throw new PaymentException("Could not close the previous payment page", e);
        }
    }

    @Override
    public WebhookEvent parseWebhook(String payload, String signatureHeader) {
        if (!StringUtils.hasText(webhookSecret)) {
            throw new BadRequestException("Webhook secret is not configured");
        }
        try {
            Webhook.constructEvent(payload, signatureHeader, webhookSecret); // throws if the signature is wrong
            // Read the fields we need from the raw JSON, so this works whatever API version the account uses.
            JsonNode root = objectMapper.readTree(payload);
            return new WebhookEvent(Objects.requireNonNullElse(stringOrNull(root.path("type")), ""), stringOrNull(root.path("data").path("object").path("id")));
        } catch (SignatureVerificationException e) {
            throw new BadRequestException("Invalid Stripe signature");
        } catch (JacksonException e) {
            throw new BadRequestException("Invalid webhook payload");
        }
    }

    private static String stringOrNull(JsonNode node) {
        return node.isString() ? node.stringValue() : null;
    }

    static long toMinorUnits(BigDecimal amount) {
        return amount.movePointRight(2).longValueExact();
    }

    private void requireEnabled() {
        if (!isEnabled()) {
            throw new BadRequestException("Card payments are not available right now");
        }
    }

    /** Fees are separate lines so the Stripe receipt matches the order total. Zero fees are left out. */
    private static void addFeeLine(SessionCreateParams.Builder params, String currency, String name, BigDecimal amount) {
        if (amount == null || amount.signum() <= 0) {
            return;
        }
        params.addLineItem(SessionCreateParams.LineItem.builder()
                .setQuantity(1L)
                .setPriceData(SessionCreateParams.LineItem.PriceData.builder()
                        .setCurrency(currency)
                        .setUnitAmount(toMinorUnits(amount))
                        .setProductData(SessionCreateParams.LineItem.PriceData.ProductData.builder()
                                .setName(name)
                                .build())
                        .build())
                .build());
    }
}

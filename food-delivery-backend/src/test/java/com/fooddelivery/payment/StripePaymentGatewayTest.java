package com.fooddelivery.payment;

import tools.jackson.databind.ObjectMapper;
import com.fooddelivery.common.exception.BadRequestException;
import com.fooddelivery.order.Order;
import com.stripe.net.Webhook;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Tests the real Stripe adapter without network calls. */
class StripePaymentGatewayTest {

    private static final String WEBHOOK_SECRET = "whsec_unit_test_secret";
    private static final String PAYLOAD = """
            {"id":"evt_1","type":"checkout.session.completed","data":{"object":{"id":"cs_test_123","object":"checkout.session"}}}""";

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void convertsRupeesToPaisa() {
        assertThat(StripePaymentGateway.toMinorUnits(new BigDecimal("650.50"))).isEqualTo(65050);
        assertThat(StripePaymentGateway.toMinorUnits(new BigDecimal("1450"))).isEqualTo(145000);
    }

    @Test
    void disabledWithoutSecretKey() {
        StripePaymentGateway gateway = new StripePaymentGateway("", WEBHOOK_SECRET, objectMapper);
        assertThat(gateway.isEnabled()).isFalse();
        assertThatThrownBy(() -> gateway.createCheckoutSession(new Order(), "pkr", "s", "c"))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void acceptsCorrectlySignedWebhook() throws Exception {
        StripePaymentGateway gateway = new StripePaymentGateway("sk_test_x", WEBHOOK_SECRET, objectMapper);
        PaymentGateway.WebhookEvent event = gateway.parseWebhook(PAYLOAD, sign(PAYLOAD, WEBHOOK_SECRET));
        assertThat(event.type()).isEqualTo("checkout.session.completed");
        assertThat(event.sessionId()).isEqualTo("cs_test_123");
    }

    @Test
    void rejectsWebhookSignedWithAnotherSecret() throws Exception {
        StripePaymentGateway gateway = new StripePaymentGateway("sk_test_x", WEBHOOK_SECRET, objectMapper);
        String forged = sign(PAYLOAD, "whsec_attacker");
        assertThatThrownBy(() -> gateway.parseWebhook(PAYLOAD, forged)).isInstanceOf(BadRequestException.class);
    }

    @Test
    void rejectsModifiedPayload() throws Exception {
        StripePaymentGateway gateway = new StripePaymentGateway("sk_test_x", WEBHOOK_SECRET, objectMapper);
        String signature = sign(PAYLOAD, WEBHOOK_SECRET);
        String modified = PAYLOAD.replace("cs_test_123", "cs_test_999");
        assertThatThrownBy(() -> gateway.parseWebhook(modified, signature)).isInstanceOf(BadRequestException.class);
    }

    @Test
    void rejectsWebhookWhenSecretIsNotConfigured() {
        StripePaymentGateway gateway = new StripePaymentGateway("sk_test_x", "", objectMapper);
        assertThatThrownBy(() -> gateway.parseWebhook(PAYLOAD, "t=1,v1=abc")).isInstanceOf(BadRequestException.class);
    }

    /** Builds a Stripe-Signature header the same way Stripe does. */
    private static String sign(String payload, String secret) throws Exception {
        long timestamp = System.currentTimeMillis() / 1000;
        String signature = Webhook.Util.computeHmacSha256(secret, timestamp + "." + payload);
        return "t=" + timestamp + ",v1=" + signature;
    }
}

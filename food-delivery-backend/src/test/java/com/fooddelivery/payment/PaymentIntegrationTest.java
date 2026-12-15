package com.fooddelivery.payment;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.endsWith;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class PaymentIntegrationTest {

    @TestConfiguration
    static class FakeStripeConfig {
        @Bean
        @Primary
        FakePaymentGateway fakePaymentGateway() {
            return new FakePaymentGateway();
        }
    }

    private static final String ADDRESS = """
            {"street":"House 12, Street 4","city":"Karachi","postalCode":"75500"}""";

    @Autowired
    private MockMvc mvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private FakePaymentGateway stripe;

    private String ownerToken;
    private String customerToken;
    private long restaurantId;
    private long foodId;

    @BeforeEach
    void setUp() throws Exception {
        ownerToken = register("RESTAURANT_OWNER");
        customerToken = register("CUSTOMER");
        restaurantId = id(call(post("/api/owner/restaurants"), ownerToken, """
                {"name":"Pay Test Grill","address":%s}""".formatted(ADDRESS)).andExpect(status().isCreated()));
        foodId = id(call(post("/api/owner/restaurants/" + restaurantId + "/foods"), ownerToken, """
                {"name":"Chicken Tikka","price":850.00}""").andExpect(status().isCreated()));
    }

    @Test
    void configShowsCardEnabled() throws Exception {
        mvc.perform(get("/api/payments/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cardEnabled").value(true))
                .andExpect(jsonPath("$.currency").value("PKR"));
    }

    @Test
    void cardOrderIsHiddenFromRestaurantUntilPaidThenConfirmMovesItToPlaced() throws Exception {
        long orderId = placeCardOrder(2);

        // Restaurant does not see the unpaid order, and cannot move it
        call(get("/api/owner/restaurants/" + restaurantId + "/orders"), ownerToken, null)
                .andExpect(jsonPath("$", hasSize(0)));
        call(patch("/api/owner/orders/" + orderId + "/status"), ownerToken, "{\"status\":\"ACCEPTED\"}")
                .andExpect(status().isNotFound());

        // Start checkout: returns the Stripe page
        call(post("/api/orders/" + orderId + "/payment"), customerToken, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url", startsWith("https://checkout.stripe.test/")));
        String sessionId = stripe.lastSessionId;
        // Stripe sends the customer back to the tracking page of this order
        assertThat(stripe.lastSuccessUrl).endsWith("/orders/" + orderId + "?payment=success&session_id={CHECKOUT_SESSION_ID}");
        assertThat(stripe.lastCancelUrl).endsWith("/orders/" + orderId + "?payment=cancelled");

        // Confirm before paying: nothing changes
        confirm(sessionId).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PENDING_PAYMENT"));

        // Customer pays on Stripe, comes back, frontend confirms
        stripe.markPaid(sessionId);
        confirm(sessionId)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PLACED"))
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.paymentMethod").value("CARD"))
                .andExpect(jsonPath("$.timeline[0].status").value("PENDING_PAYMENT"))
                .andExpect(jsonPath("$.timeline[1].status").value("PLACED"));

        // Confirming again is harmless
        confirm(sessionId).andExpect(status().isOk()).andExpect(jsonPath("$.paymentStatus").value("PAID"));

        // Now the restaurant sees it
        call(get("/api/owner/restaurants/" + restaurantId + "/orders"), ownerToken, null)
                .andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void webhookNeedsValidSignatureAndMarksOrderPaid() throws Exception {
        long orderId = placeCardOrder(1);
        call(post("/api/orders/" + orderId + "/payment"), customerToken, null).andExpect(status().isOk());
        String sessionId = stripe.lastSessionId;
        stripe.markPaid(sessionId);

        String payload = "checkout.session.completed|" + sessionId;
        mvc.perform(post("/api/payments/webhook").content(payload).header("Stripe-Signature", "forged"))
                .andExpect(status().isBadRequest());
        call(get("/api/orders/" + orderId), customerToken, null).andExpect(jsonPath("$.status").value("PENDING_PAYMENT"));

        mvc.perform(post("/api/payments/webhook").content(payload).header("Stripe-Signature", FakePaymentGateway.VALID_SIGNATURE))
                .andExpect(status().isOk());
        call(get("/api/orders/" + orderId), customerToken, null)
                .andExpect(jsonPath("$.status").value("PLACED"))
                .andExpect(jsonPath("$.paymentStatus").value("PAID"));
    }

    @Test
    void ownerRejectingPaidOrderRefundsIt() throws Exception {
        long orderId = placeAndPayCardOrder();

        call(patch("/api/owner/orders/" + orderId + "/status"), ownerToken, "{\"status\":\"CANCELLED\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.paymentStatus").value("REFUNDED"));
        assertThat(stripe.refundedIntents).contains("pi_" + stripe.lastSessionId);
    }

    @Test
    void customerCancellingPaidOrderRefundsIt() throws Exception {
        long orderId = placeAndPayCardOrder();
        call(patch("/api/orders/" + orderId + "/cancel"), customerToken, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("REFUNDED"));
    }

    @Test
    void unpaidCardOrderCanBeCancelledWithoutRefund() throws Exception {
        long orderId = placeCardOrder(1);
        int refundsBefore = stripe.refundedIntents.size();
        call(patch("/api/orders/" + orderId + "/cancel"), customerToken, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.paymentStatus").value("PENDING"));
        assertThat(stripe.refundedIntents).hasSize(refundsBefore);
    }

    @Test
    void expiredSessionMarksPaymentFailedAndCustomerCanRetry() throws Exception {
        long orderId = placeCardOrder(1);
        call(post("/api/orders/" + orderId + "/payment"), customerToken, null).andExpect(status().isOk());
        String first = stripe.lastSessionId;
        stripe.markExpired(first);
        confirm(first).andExpect(jsonPath("$.paymentStatus").value("FAILED"))
                .andExpect(jsonPath("$.status").value("PENDING_PAYMENT"));

        // Retry with a new session
        call(post("/api/orders/" + orderId + "/payment"), customerToken, null).andExpect(status().isOk());
        String second = stripe.lastSessionId;
        assertThat(second).isNotEqualTo(first);
        stripe.markPaid(second);
        confirm(second).andExpect(jsonPath("$.status").value("PLACED"));
    }

    @Test
    void startingCheckoutAgainClosesTheOpenSession() throws Exception {
        long orderId = placeCardOrder(1);
        call(post("/api/orders/" + orderId + "/payment"), customerToken, null).andExpect(status().isOk());
        String first = stripe.lastSessionId;

        call(post("/api/orders/" + orderId + "/payment"), customerToken, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url", startsWith("https://checkout.stripe.test/")));
        assertThat(stripe.lastSessionId).isNotEqualTo(first);
        assertThat(stripe.expiredSessions).contains(first);
    }

    @Test
    void startingCheckoutAfterPayingInAnotherTabGoesToTheOrder() throws Exception {
        long orderId = placeCardOrder(1);
        call(post("/api/orders/" + orderId + "/payment"), customerToken, null).andExpect(status().isOk());
        String first = stripe.lastSessionId;
        stripe.markPaid(first); // paid in the other tab, webhook not here yet

        call(post("/api/orders/" + orderId + "/payment"), customerToken, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url", endsWith("/orders/" + orderId)));
        assertThat(stripe.lastSessionId).isEqualTo(first); // no new Stripe page
        assertThat(stripe.expiredSessions).doesNotContain(first);
        call(get("/api/orders/" + orderId), customerToken, null)
                .andExpect(jsonPath("$.status").value("PLACED"))
                .andExpect(jsonPath("$.paymentStatus").value("PAID"));
    }

    @Test
    void aSecondPaidSessionForAPaidOrderIsRefunded() throws Exception {
        long orderId = placeCardOrder(1);
        call(post("/api/orders/" + orderId + "/payment"), customerToken, null).andExpect(status().isOk());
        String first = stripe.lastSessionId;
        call(post("/api/orders/" + orderId + "/payment"), customerToken, null).andExpect(status().isOk());
        String second = stripe.lastSessionId;

        // Both end up paid on Stripe (e.g. the first was paid while it was being closed)
        stripe.markPaid(second);
        confirm(second).andExpect(jsonPath("$.status").value("PLACED"));
        stripe.markPaid(first);
        confirm(first).andExpect(status().isOk());

        assertThat(stripe.refundedIntents).contains("pi_" + first).doesNotContain("pi_" + second);
        call(get("/api/orders/" + orderId), customerToken, null)
                .andExpect(jsonPath("$.status").value("PLACED"))
                .andExpect(jsonPath("$.paymentStatus").value("PAID"));
    }

    @Test
    void amountMismatchIsRejected() throws Exception {
        long orderId = placeCardOrder(1);
        call(post("/api/orders/" + orderId + "/payment"), customerToken, null).andExpect(status().isOk());
        stripe.markPaidWithAmount(stripe.lastSessionId, 100); // Rs 1 instead of Rs 850
        confirm(stripe.lastSessionId).andExpect(status().isBadRequest());
        call(get("/api/orders/" + orderId), customerToken, null).andExpect(jsonPath("$.status").value("PENDING_PAYMENT"));
    }

    @Test
    void anotherCustomerCannotConfirmMySession() throws Exception {
        long orderId = placeCardOrder(1);
        call(post("/api/orders/" + orderId + "/payment"), customerToken, null).andExpect(status().isOk());
        String other = register("CUSTOMER");
        call(post("/api/payments/confirm"), other, "{\"sessionId\":\"" + stripe.lastSessionId + "\"}")
                .andExpect(status().isNotFound());
        call(post("/api/orders/" + orderId + "/payment"), other, null).andExpect(status().isNotFound());
    }

    @Test
    void cashOrderIsPlacedImmediatelyAndPaidOnDelivery() throws Exception {
        call(post("/api/cart/items"), customerToken, "{\"foodId\":" + foodId + ",\"quantity\":1}").andExpect(status().isOk());
        long orderId = id(call(post("/api/orders"), customerToken, "{\"deliveryAddress\":" + ADDRESS + "}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PLACED"))
                .andExpect(jsonPath("$.paymentMethod").value("CASH_ON_DELIVERY"))
                .andExpect(jsonPath("$.paymentStatus").value("PENDING")));

        // Cash orders cannot go to Stripe
        call(post("/api/orders/" + orderId + "/payment"), customerToken, null).andExpect(status().isBadRequest());

        for (String s : new String[]{"ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"}) {
            call(patch("/api/owner/orders/" + orderId + "/status"), ownerToken, "{\"status\":\"" + s + "\"}")
                    .andExpect(status().isOk());
        }
        call(get("/api/orders/" + orderId), customerToken, null).andExpect(jsonPath("$.paymentStatus").value("PAID"));
    }

    // ---------- helpers ----------

    private long placeCardOrder(int qty) throws Exception {
        call(post("/api/cart/items"), customerToken, "{\"foodId\":" + foodId + ",\"quantity\":" + qty + "}")
                .andExpect(status().isOk());
        return id(call(post("/api/orders"), customerToken,
                "{\"deliveryAddress\":" + ADDRESS + ",\"paymentMethod\":\"CARD\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING_PAYMENT"))
                .andExpect(jsonPath("$.paymentStatus").value("PENDING")));
    }

    private long placeAndPayCardOrder() throws Exception {
        long orderId = placeCardOrder(1);
        call(post("/api/orders/" + orderId + "/payment"), customerToken, null).andExpect(status().isOk());
        stripe.markPaid(stripe.lastSessionId);
        confirm(stripe.lastSessionId).andExpect(jsonPath("$.status").value("PLACED"));
        return orderId;
    }

    private ResultActions confirm(String sessionId) throws Exception {
        return call(post("/api/payments/confirm"), customerToken, "{\"sessionId\":\"" + sessionId + "\"}");
    }

    private String register(String role) throws Exception {
        String body = """
                {"fullName":"Pay %s","email":"%s","password":"Password@123","role":"%s"}
                """.formatted(role, "pay-" + UUID.randomUUID() + "@test.local", role);
        return json(mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())).get("token").asText();
    }

    private ResultActions call(MockHttpServletRequestBuilder req, String token, String body) throws Exception {
        req.header("Authorization", "Bearer " + token);
        if (body != null) {
            req.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        return mvc.perform(req);
    }

    private JsonNode json(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private long id(ResultActions result) throws Exception {
        return json(result).get("id").asLong();
    }
}

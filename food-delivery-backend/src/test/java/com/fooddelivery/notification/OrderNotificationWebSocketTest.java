package com.fooddelivery.notification;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.MediaType;
import org.springframework.messaging.converter.JacksonJsonMessageConverter;
import org.springframework.messaging.simp.stomp.StompFrameHandler;
import org.springframework.messaging.simp.stomp.StompHeaders;
import org.springframework.messaging.simp.stomp.StompSession;
import org.springframework.messaging.simp.stomp.StompSessionHandlerAdapter;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.web.socket.WebSocketHttpHeaders;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;

import java.lang.reflect.Type;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Real server + real STOMP client: checks who receives which order notification. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
class OrderNotificationWebSocketTest {

    private static final String ADDRESS = """
            {"street":"House 12, Street 4","city":"Karachi"}""";

    @LocalServerPort
    private int port;
    @Autowired
    private MockMvc mvc;
    @Autowired
    private JsonMapper objectMapper;

    private WebSocketStompClient stompClient;
    private final List<StompSession> sessions = new ArrayList<>();

    private String ownerToken;
    private String customerToken;
    private long restaurantId;
    private long foodId;

    @BeforeEach
    void setUp() throws Exception {
        stompClient = new WebSocketStompClient(new StandardWebSocketClient());
        stompClient.setMessageConverter(new JacksonJsonMessageConverter(objectMapper));

        ownerToken = register("RESTAURANT_OWNER");
        customerToken = register("CUSTOMER");
        restaurantId = id(call(post("/api/owner/restaurants"), ownerToken,
                "{\"name\":\"Live Grill\",\"address\":" + ADDRESS + "}").andExpect(status().isCreated()));
        foodId = id(call(post("/api/owner/restaurants/" + restaurantId + "/foods"), ownerToken,
                "{\"name\":\"Biryani\",\"price\":450}").andExpect(status().isCreated()));
    }

    @AfterEach
    void tearDown() {
        sessions.forEach(s -> {
            if (s.isConnected()) s.disconnect();
        });
        stompClient.stop();
    }

    @Test
    void ownerHearsAboutNewOrderAndCustomerHearsAboutStatusChanges() throws Exception {
        BlockingQueue<JsonNode> ownerInbox = listen(ownerToken);
        BlockingQueue<JsonNode> customerInbox = listen(customerToken);

        long orderId = placeCashOrder();

        JsonNode toOwner = next(ownerInbox);
        assertThat(toOwner.get("type").asText()).isEqualTo("NEW_ORDER");
        assertThat(toOwner.get("order").get("id").asLong()).isEqualTo(orderId);
        assertThat(toOwner.get("message").asText()).contains("New order #" + orderId).contains("Rs 450");

        JsonNode placedToCustomer = next(customerInbox);
        assertThat(placedToCustomer.get("order").get("status").asText()).isEqualTo("PLACED");

        call(patch("/api/owner/orders/" + orderId + "/status"), ownerToken, "{\"status\":\"ACCEPTED\"}")
                .andExpect(status().isOk());

        JsonNode toCustomer = next(customerInbox);
        assertThat(toCustomer.get("type").asText()).isEqualTo("ORDER_UPDATED");
        assertThat(toCustomer.get("order").get("status").asText()).isEqualTo("ACCEPTED");
        assertThat(toCustomer.get("message").asText()).isEqualTo("Order #" + orderId + " is accepted by the restaurant");

        // Owner also gets a silent update (keeps other tabs in sync)
        JsonNode silentToOwner = next(ownerInbox);
        assertThat(silentToOwner.get("message").isNull()).isTrue();
    }

    @Test
    void otherUsersReceiveNothing() throws Exception {
        BlockingQueue<JsonNode> strangerInbox = listen(register("CUSTOMER"));
        BlockingQueue<JsonNode> otherOwnerInbox = listen(register("RESTAURANT_OWNER"));

        long orderId = placeCashOrder();
        call(patch("/api/owner/orders/" + orderId + "/status"), ownerToken, "{\"status\":\"ACCEPTED\"}")
                .andExpect(status().isOk());

        assertThat(strangerInbox.poll(1500, TimeUnit.MILLISECONDS)).isNull();
        assertThat(otherOwnerInbox.poll(200, TimeUnit.MILLISECONDS)).isNull();
    }

    @Test
    void ownerHearsWhenCustomerCancels() throws Exception {
        long orderId = placeCashOrder();
        BlockingQueue<JsonNode> ownerInbox = listen(ownerToken);

        call(patch("/api/orders/" + orderId + "/cancel"), customerToken, null).andExpect(status().isOk());

        JsonNode msg = next(ownerInbox);
        assertThat(msg.get("order").get("status").asText()).isEqualTo("CANCELLED");
        assertThat(msg.get("message").asText()).contains("cancelled by the customer");
    }

    @Test
    void connectWithoutValidTokenIsRejected() {
        assertThatThrownBy(() -> connect(null)).isNotNull();
        assertThatThrownBy(() -> connect("Bearer not.a.real.token")).isNotNull();
    }

    @Test
    void subscribingToSomeoneElsesChannelIsRejected() throws Exception {
        StompSession session = connect("Bearer " + customerToken);
        session.subscribe("/queue/orders", new CollectingHandler(new LinkedBlockingQueue<>()));
        // The server answers a forbidden SUBSCRIBE with an ERROR frame and closes the connection.
        long deadline = System.currentTimeMillis() + 5000;
        while (session.isConnected() && System.currentTimeMillis() < deadline) {
            Thread.sleep(100);
        }
        assertThat(session.isConnected()).isFalse();
    }

    // ---------- helpers ----------

    private BlockingQueue<JsonNode> listen(String token) throws Exception {
        BlockingQueue<JsonNode> inbox = new LinkedBlockingQueue<>();
        StompSession session = connect("Bearer " + token);
        session.subscribe("/user/queue/orders", new CollectingHandler(inbox));
        Thread.sleep(300); // give the broker a moment to register the subscription
        return inbox;
    }

    private StompSession connect(String authorization) throws Exception {
        StompHeaders headers = new StompHeaders();
        if (authorization != null) {
            headers.add("Authorization", authorization);
        }
        StompSession session = stompClient
                .connectAsync("ws://localhost:" + port + "/ws", new WebSocketHttpHeaders(), headers,
                        new StompSessionHandlerAdapter() {
                        })
                .get(5, TimeUnit.SECONDS);
        sessions.add(session);
        return session;
    }

    private static JsonNode next(BlockingQueue<JsonNode> inbox) throws InterruptedException {
        JsonNode msg = inbox.poll(5, TimeUnit.SECONDS);
        assertThat(msg).as("expected a WebSocket message").isNotNull();
        return msg;
    }

    private record CollectingHandler(BlockingQueue<JsonNode> inbox) implements StompFrameHandler {
        @Override
        public Type getPayloadType(StompHeaders headers) {
            return JsonNode.class;
        }

        @Override
        public void handleFrame(StompHeaders headers, Object payload) {
            inbox.add((JsonNode) payload);
        }
    }

    private long placeCashOrder() throws Exception {
        call(post("/api/cart/items"), customerToken, "{\"foodId\":" + foodId + ",\"quantity\":1}")
                .andExpect(status().isOk());
        return id(call(post("/api/orders"), customerToken, "{\"deliveryAddress\":" + ADDRESS + "}")
                .andExpect(status().isCreated()));
    }

    private String register(String role) throws Exception {
        String body = """
                {"fullName":"WS %s","email":"%s","password":"Password@123","role":"%s"}
                """.formatted(role, "ws-" + UUID.randomUUID() + "@test.local", role);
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

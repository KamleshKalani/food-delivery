package com.fooddelivery.support;

import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Small helpers for integration tests: register users, build a restaurant, place and deliver orders. */
public class TestApi {

    public static final String ADDRESS = """
            {"street":"House 12, Street 4","city":"Karachi","postalCode":"75500"}""";

    private final MockMvc mvc;
    private final ObjectMapper objectMapper;

    public TestApi(MockMvc mvc, ObjectMapper objectMapper) {
        this.mvc = mvc;
        this.objectMapper = objectMapper;
    }

    public record User(String token, String fullName) {
    }

    public User register(String role, String fullName) throws Exception {
        String email = role.toLowerCase() + "-" + UUID.randomUUID() + "@test.local";
        String body = """
                {"fullName":"%s","email":"%s","password":"Password@123","role":"%s"}
                """.formatted(fullName, email, role);
        String token = json(mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())).get("token").asString();
        return new User(token, fullName);
    }

    /** Creates a restaurant; extraJson is appended to the body, e.g. {@code ,"deliveryFee":150}. */
    public long restaurant(String ownerToken, String name, String extraJson) throws Exception {
        String body = """
                {"name":"%s","cuisineType":"Fast Food","phone":"03001234567","address":%s%s}
                """.formatted(name, ADDRESS, extraJson);
        return id(call(post("/api/owner/restaurants"), ownerToken, body).andExpect(status().isCreated()));
    }

    public long food(String ownerToken, long restaurantId, String name, String price) throws Exception {
        String body = """
                {"name":"%s","price":%s}""".formatted(name, price);
        return id(call(post("/api/owner/restaurants/" + restaurantId + "/foods"), ownerToken, body)
                .andExpect(status().isCreated()));
    }

    public ResultActions addToCart(String customerToken, long foodId, int quantity) throws Exception {
        return call(post("/api/cart/items"), customerToken, "{\"foodId\":" + foodId + ",\"quantity\":" + quantity + "}");
    }

    public ResultActions checkout(String customerToken) throws Exception {
        return call(post("/api/orders"), customerToken, "{\"deliveryAddress\":" + ADDRESS + "}");
    }

    public long placeOrder(String customerToken, long foodId, int quantity) throws Exception {
        addToCart(customerToken, foodId, quantity).andExpect(status().isOk());
        return id(checkout(customerToken).andExpect(status().isCreated()));
    }

    public void moveTo(String ownerToken, long orderId, String... statuses) throws Exception {
        for (String s : statuses) {
            call(patch("/api/owner/orders/" + orderId + "/status"), ownerToken, "{\"status\":\"" + s + "\"}")
                    .andExpect(status().isOk());
        }
    }

    public void deliver(String ownerToken, long orderId) throws Exception {
        moveTo(ownerToken, orderId, "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED");
    }

    public ResultActions call(MockHttpServletRequestBuilder req, String token, String body) throws Exception {
        if (token != null) {
            req.header("Authorization", "Bearer " + token);
        }
        if (body != null) {
            req.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        return mvc.perform(req);
    }

    public JsonNode json(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    public long id(ResultActions result) throws Exception {
        return json(result).get("id").asLong();
    }
}

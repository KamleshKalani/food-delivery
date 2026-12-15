package com.fooddelivery.order;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** End-to-end flow for phase 2: owner builds a menu, customer orders, owner moves the order through its statuses. */
@SpringBootTest
@AutoConfigureMockMvc
class OrderFlowIntegrationTest {

    private static final String ADDRESS = """
            {"street":"House 12, Street 4","city":"Karachi","postalCode":"75500"}""";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String ownerToken;
    private String customerToken;
    private long restaurantId;
    private long burgerId;
    private long friesId;

    @BeforeEach
    void setUp() throws Exception {
        ownerToken = register("RESTAURANT_OWNER");
        customerToken = register("CUSTOMER");

        restaurantId = createRestaurant(ownerToken, "Burger Point");
        long categoryId = id(call(post("/api/owner/restaurants/" + restaurantId + "/categories"), ownerToken,
                "{\"name\":\"Burgers\"}").andExpect(status().isCreated()));

        burgerId = createFood(ownerToken, restaurantId, "Zinger Burger", "650.00", categoryId);
        friesId = createFood(ownerToken, restaurantId, "Fries", "250.50", null);
    }

    @Test
    void fullOrderFlow() throws Exception {
        // Public menu: Burgers section + "Other" section
        mvc.perform(get("/api/restaurants/" + restaurantId + "/menu"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sections", hasSize(2)))
                .andExpect(jsonPath("$.sections[0].name").value("Burgers"))
                .andExpect(jsonPath("$.sections[1].name").value("Other"));

        // Cart: 2 burgers + 1 fries, then add 1 more burger (merges into the same line)
        call(post("/api/cart/items"), customerToken, cartItem(burgerId, 2)).andExpect(status().isOk());
        call(post("/api/cart/items"), customerToken, cartItem(friesId, 1)).andExpect(status().isOk());
        call(post("/api/cart/items"), customerToken, cartItem(burgerId, 1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.totalQuantity").value(4))
                .andExpect(jsonPath("$.total").value(2200.50)); // 3 x 650 + 250.50

        // Checkout
        JsonNode order = json(call(post("/api/orders"), customerToken,
                "{\"deliveryAddress\":" + ADDRESS + "}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PLACED"))
                .andExpect(jsonPath("$.totalAmount").value(2200.50))
                .andExpect(jsonPath("$.deliveryAddress.city").value("Karachi")));
        long orderId = order.get("id").asLong();

        // Cart is empty after checkout
        call(get("/api/cart"), customerToken, null)
                .andExpect(jsonPath("$.items", hasSize(0)));

        // Price change after the order does not change the order
        call(put("/api/owner/foods/" + burgerId), ownerToken,
                foodJson("Zinger Burger", "999.00", null)).andExpect(status().isOk());
        call(get("/api/orders/" + orderId), customerToken, null)
                .andExpect(jsonPath("$.totalAmount").value(2200.50));

        // Owner sees the order and moves it through the lifecycle
        call(get("/api/owner/restaurants/" + restaurantId + "/orders"), ownerToken, null)
                .andExpect(jsonPath("$", hasSize(1)));
        for (String s : new String[]{"ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"}) {
            call(patch("/api/owner/orders/" + orderId + "/status"), ownerToken, "{\"status\":\"" + s + "\"}")
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value(s));
        }

        // Customer sees the final status
        call(get("/api/orders"), customerToken, null)
                .andExpect(jsonPath("$[0].status").value("DELIVERED"));
    }

    @Test
    void invalidStatusJumpIsRejected() throws Exception {
        long orderId = placeOrder();
        call(patch("/api/owner/orders/" + orderId + "/status"), ownerToken, "{\"status\":\"DELIVERED\"}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void customerCanCancelOnlyBeforeAccepted() throws Exception {
        long first = placeOrder();
        call(patch("/api/orders/" + first + "/cancel"), customerToken, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        long second = placeOrder();
        call(patch("/api/owner/orders/" + second + "/status"), ownerToken, "{\"status\":\"ACCEPTED\"}")
                .andExpect(status().isOk());
        call(patch("/api/orders/" + second + "/cancel"), customerToken, null)
                .andExpect(status().isBadRequest());
    }

    @Test
    void cartAcceptsOneRestaurantOnly() throws Exception {
        long otherRestaurant = createRestaurant(ownerToken, "Pizza House");
        long pizzaId = createFood(ownerToken, otherRestaurant, "Pizza", "1200.00", null);

        call(post("/api/cart/items"), customerToken, cartItem(burgerId, 1)).andExpect(status().isOk());
        call(post("/api/cart/items"), customerToken, cartItem(pizzaId, 1)).andExpect(status().isConflict());

        // After clearing, the other restaurant is fine
        call(delete("/api/cart"), customerToken, null).andExpect(status().isNoContent());
        call(post("/api/cart/items"), customerToken, cartItem(pizzaId, 1)).andExpect(status().isOk());
    }

    @Test
    void ownerCannotTouchAnotherOwnersRestaurant() throws Exception {
        String otherOwner = register("RESTAURANT_OWNER");
        call(post("/api/owner/restaurants/" + restaurantId + "/foods"), otherOwner,
                foodJson("Hacked", "1.00", null)).andExpect(status().isForbidden());
        call(put("/api/owner/foods/" + burgerId), otherOwner,
                foodJson("Hacked", "1.00", null)).andExpect(status().isForbidden());

        long orderId = placeOrder();
        call(patch("/api/owner/orders/" + orderId + "/status"), otherOwner, "{\"status\":\"ACCEPTED\"}")
                .andExpect(status().isForbidden());
    }

    @Test
    void customerCannotSeeAnotherCustomersOrder() throws Exception {
        long orderId = placeOrder();
        String otherCustomer = register("CUSTOMER");
        call(get("/api/orders/" + orderId), otherCustomer, null).andExpect(status().isNotFound());
    }

    @Test
    void rolesAreEnforced() throws Exception {
        // Customer cannot use owner endpoints; owner cannot use the cart
        call(post("/api/owner/restaurants"), customerToken, restaurantJson("Nope")).andExpect(status().isForbidden());
        call(get("/api/cart"), ownerToken, null).andExpect(status().isForbidden());
        // Browsing is public
        mvc.perform(get("/api/restaurants")).andExpect(status().isOk());
    }

    @Test
    void unavailableAndDeletedFoodCannotBeOrdered() throws Exception {
        call(post("/api/cart/items"), customerToken, cartItem(burgerId, 1)).andExpect(status().isOk());

        // Owner marks it unavailable: checkout fails, new adds fail, menu hides it
        call(patch("/api/owner/foods/" + burgerId + "/availability"), ownerToken, "{\"available\":false}")
                .andExpect(status().isOk());
        call(post("/api/orders"), customerToken, "{\"deliveryAddress\":" + ADDRESS + "}")
                .andExpect(status().isBadRequest());
        call(post("/api/cart/items"), customerToken, cartItem(burgerId, 1)).andExpect(status().isBadRequest());
        mvc.perform(get("/api/restaurants/" + restaurantId + "/menu"))
                .andExpect(jsonPath("$.sections", hasSize(1)));

        // Deleting the dish removes it from the cart
        call(delete("/api/owner/foods/" + burgerId), ownerToken, null).andExpect(status().isNoContent());
        call(get("/api/cart"), customerToken, null).andExpect(jsonPath("$.items", hasSize(0)));
    }

    @Test
    void closedRestaurantCannotTakeOrders() throws Exception {
        call(patch("/api/owner/restaurants/" + restaurantId + "/open"), ownerToken, "{\"open\":false}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.open").value(false));
        call(post("/api/cart/items"), customerToken, cartItem(burgerId, 1)).andExpect(status().isBadRequest());
    }

    @Test
    void timelineRecordsEveryStatusChange() throws Exception {
        long orderId = placeOrder();
        for (String s : new String[]{"ACCEPTED", "PREPARING"}) {
            call(patch("/api/owner/orders/" + orderId + "/status"), ownerToken, "{\"status\":\"" + s + "\"}")
                    .andExpect(status().isOk());
        }

        call(get("/api/orders/" + orderId), customerToken, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.restaurantPhone").value("03001234567"))
                .andExpect(jsonPath("$.timeline", hasSize(3)))
                .andExpect(jsonPath("$.timeline[0].status").value("PLACED"))
                .andExpect(jsonPath("$.timeline[1].status").value("ACCEPTED"))
                .andExpect(jsonPath("$.timeline[2].status").value("PREPARING"))
                .andExpect(jsonPath("$.timeline[2].at").isNotEmpty());

        long cancelled = placeOrder();
        call(patch("/api/orders/" + cancelled + "/cancel"), customerToken, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timeline", hasSize(2)))
                .andExpect(jsonPath("$.timeline[1].status").value("CANCELLED"));
    }

    // ---------- helpers ----------

    private long placeOrder() throws Exception {
        call(post("/api/cart/items"), customerToken, cartItem(burgerId, 1)).andExpect(status().isOk());
        return id(call(post("/api/orders"), customerToken, "{\"deliveryAddress\":" + ADDRESS + "}")
                .andExpect(status().isCreated()));
    }

    private String register(String role) throws Exception {
        String email = role.toLowerCase() + "-" + UUID.randomUUID() + "@test.local";
        String body = """
                {"fullName":"Test %s","email":"%s","password":"Password@123","role":"%s"}
                """.formatted(role, email, role);
        return json(mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())).get("token").asText();
    }

    private long createRestaurant(String token, String name) throws Exception {
        return id(call(post("/api/owner/restaurants"), token, restaurantJson(name)).andExpect(status().isCreated()));
    }

    @Test
    void cartItemsIncludeTheDishPhoto() throws Exception {
        long foodId = id(call(post("/api/owner/restaurants/" + restaurantId + "/foods"), ownerToken, """
                {"name":"Shake","price":300.00,"imageUrl":"https://example.com/shake.jpg"}""")
                .andExpect(status().isCreated()));

        call(post("/api/cart/items"), customerToken, cartItem(foodId, 1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].foodName").value("Shake"))
                .andExpect(jsonPath("$.items[0].imageUrl").value("https://example.com/shake.jpg"));
    }

    private long createFood(String token, long restaurant, String name, String price, Long categoryId)
            throws Exception {
        return id(call(post("/api/owner/restaurants/" + restaurant + "/foods"), token,
                foodJson(name, price, categoryId)).andExpect(status().isCreated()));
    }

    private static String restaurantJson(String name) {
        return """
                {"name":"%s","cuisineType":"Fast Food","phone":"03001234567","address":%s}
                """.formatted(name, ADDRESS);
    }

    private static String foodJson(String name, String price, Long categoryId) {
        return """
                {"name":"%s","price":%s,"vegetarian":false,"categoryId":%s}
                """.formatted(name, price, categoryId);
    }

    private static String cartItem(long foodId, int qty) {
        return "{\"foodId\":" + foodId + ",\"quantity\":" + qty + "}";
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

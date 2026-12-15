package com.fooddelivery.order;

import com.fooddelivery.support.TestApi;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Delivery time, delivery fee and minimum order: set by the owner, shown in the cart, charged at checkout. */
@SpringBootTest
@AutoConfigureMockMvc
class DeliverySettingsIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper objectMapper;

    private TestApi api;
    private String owner;
    private String customer;

    @BeforeEach
    void setUp() throws Exception {
        api = new TestApi(mvc, objectMapper);
        owner = api.register("RESTAURANT_OWNER", "Sara Ahmed").token();
        customer = api.register("CUSTOMER", "Ali Khan").token();
    }

    @Test
    void belowTheMinimumTheShortfallIsChargedAsASmallOrderFee() throws Exception {
        long restaurant = api.restaurant(owner, "Fee Grill", ",\"deliveryMinutes\":45,\"deliveryFee\":150,\"minimumOrder\":1000");
        long tikka = api.food(owner, restaurant, "Tikka", "600.00");

        mvc.perform(get("/api/restaurants/" + restaurant))
                .andExpect(jsonPath("$.deliveryMinutes").value(45))
                .andExpect(jsonPath("$.deliveryFee").value(150))
                .andExpect(jsonPath("$.minimumOrder").value(1000));

        // One tikka is Rs 400 short of the minimum: the order is not refused, the Rs 400 becomes a fee
        api.addToCart(customer, tikka, 1)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subtotal").value(600))
                .andExpect(jsonPath("$.deliveryFee").value(150))
                .andExpect(jsonPath("$.smallOrderFee").value(400))
                .andExpect(jsonPath("$.total").value(1150))
                .andExpect(jsonPath("$.amountToMinimum").value(400))
                .andExpect(jsonPath("$.deliveryMinutes").value(45));
        api.checkout(customer)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.subtotal").value(600))
                .andExpect(jsonPath("$.deliveryFee").value(150))
                .andExpect(jsonPath("$.smallOrderFee").value(400))
                .andExpect(jsonPath("$.totalAmount").value(1150));

        // Two tikkas reach the minimum: no small order fee; the order keeps the delivery fee and the estimate
        api.addToCart(customer, tikka, 2)
                .andExpect(jsonPath("$.smallOrderFee").value(0))
                .andExpect(jsonPath("$.amountToMinimum").value(0));
        api.checkout(customer)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.subtotal").value(1200))
                .andExpect(jsonPath("$.deliveryFee").value(150))
                .andExpect(jsonPath("$.smallOrderFee").value(0))
                .andExpect(jsonPath("$.totalAmount").value(1350))
                .andExpect(jsonPath("$.estimatedDeliveryMinutes").value(45));
    }

    @Test
    void orderItemsKeepTheDishPhotoFromCheckout() throws Exception {
        long restaurant = api.restaurant(owner, "Photo Grill", "");
        String body = "{\"name\":\"Tikka\",\"price\":500,\"imageUrl\":\"https://img.example/tikka.jpg\"}";
        long tikka = api.id(api.call(post("/api/owner/restaurants/" + restaurant + "/foods"), owner, body)
                .andExpect(status().isCreated()));
        long order = api.placeOrder(customer, tikka, 1);

        // The owner changes the photo later; the order still shows the one the customer saw
        api.call(put("/api/owner/foods/" + tikka), owner, body.replace("tikka.jpg", "new.jpg")).andExpect(status().isOk());
        api.call(get("/api/orders/" + order), customer, null)
                .andExpect(jsonPath("$.items[0].imageUrl").value("https://img.example/tikka.jpg"));
    }

    @Test
    void missingSettingsUseDefaultsAndBadValuesAreRejected() throws Exception {
        long restaurant = api.restaurant(owner, "Plain Cafe", "");
        mvc.perform(get("/api/restaurants/" + restaurant))
                .andExpect(jsonPath("$.deliveryMinutes").value(30))
                .andExpect(jsonPath("$.deliveryFee").value(0))
                .andExpect(jsonPath("$.minimumOrder").value(0))
                .andExpect(jsonPath("$.averageRating").doesNotExist())
                .andExpect(jsonPath("$.ratingCount").value(0));

        String bad = """
                {"name":"Bad","address":%s,"deliveryMinutes":5,"deliveryFee":-1,"minimumOrder":99999}
                """.formatted(TestApi.ADDRESS);
        api.call(post("/api/owner/restaurants"), owner, bad)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.deliveryMinutes").value("Delivery time must be at least 10 minutes"))
                .andExpect(jsonPath("$.fieldErrors.deliveryFee").value("Delivery fee cannot be negative"))
                .andExpect(jsonPath("$.fieldErrors.minimumOrder").value("Minimum order must be at most 50000"));
    }

    @Test
    void fastestSortPutsShortestDeliveryFirst() throws Exception {
        String tag = "Speed" + System.nanoTime();
        api.restaurant(owner, tag + " Slow", ",\"deliveryMinutes\":60");
        api.restaurant(owner, tag + " Quick", ",\"deliveryMinutes\":15");
        mvc.perform(get("/api/restaurants/search").param("q", tag).param("sort", "delivery_time"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].name").value(tag + " Quick"))
                .andExpect(jsonPath("$.content[1].name").value(tag + " Slow"));
    }
}

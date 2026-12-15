package com.fooddelivery.review;

import com.fooddelivery.support.TestApi;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ReviewIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper objectMapper;

    private TestApi api;
    private String owner;
    private String customer;
    private long restaurant;
    private long burger;

    @BeforeEach
    void setUp() throws Exception {
        api = new TestApi(mvc, objectMapper);
        owner = api.register("RESTAURANT_OWNER", "Sara Ahmed").token();
        customer = api.register("CUSTOMER", "Ali Raza Khan").token();
        restaurant = api.restaurant(owner, "Review Burgers", "");
        burger = api.food(owner, restaurant, "Burger", "500.00");
    }

    private org.springframework.test.web.servlet.ResultActions rate(String token, long orderId, String body) throws Exception {
        return api.call(post("/api/orders/" + orderId + "/review"), token, body);
    }

    @Test
    void customerRatesADeliveredOrderOnceAndTheRestaurantAverageUpdates() throws Exception {
        long first = api.placeOrder(customer, burger, 1);

        // Not before delivery
        rate(customer, first, "{\"rating\":5}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("You can rate an order after it is delivered"));
        api.call(get("/api/orders/" + first), customer, null).andExpect(jsonPath("$.reviewable").value(false));

        api.deliver(owner, first);
        api.call(get("/api/orders/" + first), customer, null)
                .andExpect(jsonPath("$.reviewable").value(true))
                .andExpect(jsonPath("$.review").doesNotExist());

        rate(customer, first, "{\"rating\":5,\"comment\":\"  Hot and fresh  \"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.reviewable").value(false))
                .andExpect(jsonPath("$.review.rating").value(5))
                .andExpect(jsonPath("$.review.comment").value("Hot and fresh"));

        // Only once
        rate(customer, first, "{\"rating\":1}").andExpect(status().isConflict());

        long second = api.placeOrder(customer, burger, 1);
        api.deliver(owner, second);
        rate(customer, second, "{\"rating\":4}").andExpect(status().isCreated());

        mvc.perform(get("/api/restaurants/" + restaurant))
                .andExpect(jsonPath("$.averageRating").value(4.5))
                .andExpect(jsonPath("$.ratingCount").value(2));

        // The list shows the review flag per order
        api.call(get("/api/orders"), customer, null)
                .andExpect(jsonPath("$[0].review.rating").value(4))
                .andExpect(jsonPath("$[1].review.rating").value(5));
    }

    @Test
    void reviewsArePublicNewestFirstWithAShortName() throws Exception {
        long first = api.placeOrder(customer, burger, 1);
        api.deliver(owner, first);
        rate(customer, first, "{\"rating\":3,\"comment\":\"Okay\"}").andExpect(status().isCreated());
        long second = api.placeOrder(customer, burger, 1);
        api.deliver(owner, second);
        rate(customer, second, "{\"rating\":5}").andExpect(status().isCreated());

        mvc.perform(get("/api/restaurants/" + restaurant + "/reviews").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].rating").value(5))
                .andExpect(jsonPath("$.content[0].customerName").value("Ali K."))
                .andExpect(jsonPath("$.totalElements").value(2));

        mvc.perform(get("/api/restaurants/999999/reviews")).andExpect(status().isNotFound());
    }

    @Test
    void ratingMustBeOneToFiveAndOnlyTheOwnerOfTheOrderCanRate() throws Exception {
        long order = api.placeOrder(customer, burger, 1);
        api.deliver(owner, order);

        rate(customer, order, "{\"rating\":6}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.rating").value("Choose a rating from 1 to 5"));
        rate(customer, order, "{}").andExpect(status().isBadRequest());
        rate(customer, order, "{\"rating\":4,\"comment\":\"" + "x".repeat(501) + "\"}").andExpect(status().isBadRequest());

        String stranger = api.register("CUSTOMER", "Other Person").token();
        rate(stranger, order, "{\"rating\":1}").andExpect(status().isNotFound());
        rate(owner, order, "{\"rating\":1}").andExpect(status().isForbidden());
    }
}

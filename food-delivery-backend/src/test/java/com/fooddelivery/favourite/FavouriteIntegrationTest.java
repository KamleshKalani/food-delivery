package com.fooddelivery.favourite;

import com.fooddelivery.support.TestApi;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class FavouriteIntegrationTest {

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
    void customerSavesListsAndRemovesFavourites() throws Exception {
        long grill = api.restaurant(owner, "Fav Grill", "");
        long cafe = api.restaurant(owner, "Fav Cafe", "");

        api.call(put("/api/favourites/" + grill), customer, null).andExpect(status().isNoContent());
        api.call(put("/api/favourites/" + grill), customer, null).andExpect(status().isNoContent()); // idempotent
        api.call(put("/api/favourites/" + cafe), customer, null).andExpect(status().isNoContent());

        api.call(get("/api/favourites"), customer, null)
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].name").value("Fav Cafe")); // newest first
        api.call(get("/api/favourites/ids"), customer, null)
                .andExpect(jsonPath("$", hasSize(2)));

        api.call(delete("/api/favourites/" + grill), customer, null).andExpect(status().isNoContent());
        api.call(delete("/api/favourites/" + grill), customer, null).andExpect(status().isNoContent()); // idempotent
        api.call(get("/api/favourites/ids"), customer, null)
                .andExpect(jsonPath("$", contains((int) cafe)));

        // Another customer's list is separate
        String other = api.register("CUSTOMER", "Other Person").token();
        api.call(get("/api/favourites"), other, null).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void unknownRestaurantIs404AndOnlyCustomersHaveFavourites() throws Exception {
        api.call(put("/api/favourites/999999"), customer, null).andExpect(status().isNotFound());
        api.call(get("/api/favourites"), owner, null).andExpect(status().isForbidden());
        api.call(get("/api/favourites"), null, null).andExpect(status().isUnauthorized());
    }
}

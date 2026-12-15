package com.fooddelivery.restaurant;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The test database is shared by all test classes, so every test uses its own random cuisine and city
 * names and only looks at restaurants it created.
 */
@SpringBootTest
@AutoConfigureMockMvc
class RestaurantSearchIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String ownerToken;
    private String tag;

    @BeforeEach
    void setUp() throws Exception {
        ownerToken = register();
        tag = UUID.randomUUID().toString().substring(0, 8);
    }

    @Test
    void filtersByCuisineCaseInsensitivelyAndAcceptsSeveral() throws Exception {
        create("Grill A", "Grill" + tag, "Karachi", true);
        create("Grill B", " grill" + tag + " ", "Lahore", true);
        create("Cafe C", "Cafe" + tag, "Karachi", true);
        create("Sushi D", "Sushi" + tag, "Karachi", true);

        assertThat(names(search("cuisine=GRILL" + tag))).containsExactly("Grill A", "Grill B");
        assertThat(names(search("cuisine=grill" + tag + "&cuisine=cafe" + tag)))
                .containsExactly("Cafe C", "Grill A", "Grill B");
    }

    @Test
    void filtersByCityAndOpenNow() throws Exception {
        String city = "City" + tag;
        create("Open One", "Any", city, true);
        create("Closed One", "Any", city, false);
        create("Elsewhere", "Any", "Other" + tag, true);

        assertThat(names(search("city=" + city.toLowerCase()))).containsExactly("Open One", "Closed One");
        assertThat(names(search("city=" + city + "&openNow=true"))).containsExactly("Open One");
    }

    @Test
    void recommendedSortPutsOpenRestaurantsFirstAndNameSortIsAlphabetical() throws Exception {
        String cuisine = "Sort" + tag;
        create("Alpha", cuisine, "Karachi", false);
        create("Bravo", cuisine, "Karachi", true);
        create("Charlie", cuisine, "Karachi", true);

        assertThat(names(search("cuisine=" + cuisine))).containsExactly("Bravo", "Charlie", "Alpha");
        assertThat(names(search("cuisine=" + cuisine + "&sort=NAME"))).containsExactly("Alpha", "Bravo", "Charlie");
    }

    @Test
    void searchTextTreatsPercentAsALiteral() throws Exception {
        create("Deal 100% " + tag, "Any", "Karachi", true);
        create("Deal 1000 " + tag, "Any", "Karachi", true);

        JsonNode page = json(mvc.perform(get("/api/restaurants/search").param("q", "100% " + tag))
                .andExpect(status().isOk()));
        assertThat(names(page)).containsExactly("Deal 100% " + tag);
    }

    @Test
    void pagesResultsAndClampsPageSize() throws Exception {
        String cuisine = "Page" + tag;
        for (String name : List.of("P1", "P2", "P3")) {
            create(name, cuisine, "Karachi", true);
        }

        JsonNode second = search("cuisine=" + cuisine + "&size=2&page=1");
        assertThat(second.get("totalElements").asLong()).isEqualTo(3);
        assertThat(second.get("totalPages").asInt()).isEqualTo(2);
        assertThat(second.get("page").asInt()).isEqualTo(1);
        assertThat(names(second)).containsExactly("P3");

        assertThat(search("cuisine=" + cuisine + "&size=500").get("size").asInt())
                .isEqualTo(RestaurantService.MAX_PAGE_SIZE);
        assertThat(search("cuisine=" + cuisine + "&size=0&page=-3").get("size").asInt())
                .isEqualTo(RestaurantService.DEFAULT_PAGE_SIZE);
    }

    @Test
    void filterOptionsMergeSpellingVariantsAndCountThem() throws Exception {
        create("V1", "Wok" + tag, "Town" + tag, true);
        create("V2", "wok" + tag + " ", "town" + tag, false);

        JsonNode filters = json(mvc.perform(get("/api/restaurants/filters")).andExpect(status().isOk()));
        assertThat(option(filters.get("cuisines"), "wok" + tag)).isEqualTo(2);
        assertThat(option(filters.get("cities"), "town" + tag)).isEqualTo(2);
        assertThat(filters.get("total").asLong()).isGreaterThanOrEqualTo(2);
        assertThat(filters.get("openNow").asLong()).isGreaterThanOrEqualTo(1);
        // Restaurants created here use the defaults: free delivery, 30 minutes, so these must reflect them
        assertThat(filters.get("freeDelivery").asLong()).isGreaterThanOrEqualTo(2);
        assertThat(filters.get("fastestDeliveryMinutes").asInt()).isBetween(10, 30);
    }

    @Test
    void rejectsUnknownSortAndBadNumbers() throws Exception {
        mvc.perform(get("/api/restaurants/search?sort=price"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Unknown sort 'price'. Use recommended, name, rating or delivery_time."));
        mvc.perform(get("/api/restaurants/search?page=abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Invalid value for 'page'"));
    }

    @Test
    void searchIsPublic() throws Exception {
        mvc.perform(get("/api/restaurants/search")).andExpect(status().isOk());
        mvc.perform(get("/api/restaurants/filters")).andExpect(status().isOk());
    }

    // --- helpers ---

    private void create(String name, String cuisine, String city, boolean open) throws Exception {
        String body = """
                {"name":"%s","cuisineType":"%s","address":{"street":"Shop 1","city":"%s"}}
                """.formatted(name, cuisine, city);
        long id = json(mvc.perform(post("/api/owner/restaurants").header("Authorization", "Bearer " + ownerToken)
                .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())).get("id").asLong();
        if (!open) {
            mvc.perform(patch("/api/owner/restaurants/" + id + "/open").header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON).content("{\"open\":false}"))
                    .andExpect(status().isOk());
        }
    }

    private JsonNode search(String query) throws Exception {
        return json(mvc.perform(get("/api/restaurants/search?" + query)).andExpect(status().isOk()));
    }

    private static List<String> names(JsonNode page) {
        List<String> names = new ArrayList<>();
        page.get("content").forEach(r -> names.add(r.get("name").asString()));
        return names;
    }

    private static long option(JsonNode options, String nameIgnoringCase) {
        for (JsonNode o : options) {
            if (o.get("name").asString().equalsIgnoreCase(nameIgnoringCase)) {
                return o.get("count").asLong();
            }
        }
        return -1;
    }

    private String register() throws Exception {
        String body = """
                {"fullName":"Search Owner","email":"owner-%s@test.local","password":"Password@123","role":"RESTAURANT_OWNER"}
                """.formatted(UUID.randomUUID());
        return json(mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())).get("token").asString();
    }

    private JsonNode json(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }
}

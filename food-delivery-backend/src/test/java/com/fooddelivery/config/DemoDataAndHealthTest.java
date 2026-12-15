package com.fooddelivery.config;

import com.fooddelivery.menu.Food;
import com.fooddelivery.menu.FoodRepository;
import com.fooddelivery.restaurant.RestaurantRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "app.demo-data=true",
        "spring.datasource.url=jdbc:h2:mem:demo_data_test;MODE=MySQL;DB_CLOSE_DELAY=-1"
})
@AutoConfigureMockMvc
class DemoDataAndHealthTest {

    @Autowired
    private MockMvc mvc;
    @Autowired
    private RestaurantRepository restaurantRepository;
    @Autowired
    private DemoDataSeeder seeder;
    @Autowired
    private FoodRepository foodRepository;

    @Test
    void demoDataIsCreatedOnceAndDemoAccountsCanLogIn() throws Exception {
        assertThat(restaurantRepository.count()).isEqualTo(6);
        seeder.run(null); // second run must not duplicate anything
        assertThat(restaurantRepository.count()).isEqualTo(6);

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"customer@demo.fooddash\",\"password\":\"" + DemoDataSeeder.DEMO_PASSWORD + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("CUSTOMER"));

        mvc.perform(get("/api/restaurants?q=karachi")).andExpect(jsonPath("$.length()").value(3));
    }

    @Test
    void demoMenusHaveNoBeefAndAVegetarianDishEverywhere() {
        List<Food> foods = foodRepository.findAll();
        assertThat(foods).noneMatch(f -> (f.getName() + " " + f.getDescription()).toLowerCase().contains("beef"));
        Set<Long> withVeg = foods.stream().filter(Food::isVegetarian).map(f -> f.getRestaurant().getId()).collect(Collectors.toSet());
        assertThat(restaurantRepository.findAll()).allMatch(r -> withVeg.contains(r.getId()));
        assertThat(foods).allMatch(f -> f.getImageUrl() != null);
    }

    @Test
    void healthEndpointIsPublic() throws Exception {
        mvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
        // Nothing else from actuator is exposed
        mvc.perform(get("/actuator/env")).andExpect(status().isUnauthorized());
    }
}

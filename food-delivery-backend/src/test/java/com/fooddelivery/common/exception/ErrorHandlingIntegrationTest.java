package com.fooddelivery.common.exception;

import com.fooddelivery.order.Order;
import com.fooddelivery.order.OrderRepository;
import com.fooddelivery.support.TestApi;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ErrorHandlingIntegrationTest {

    @Autowired
    private MockMvc mvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private OrderRepository orderRepository;

    private TestApi api;
    private String customer;

    @BeforeEach
    void setUp() throws Exception {
        api = new TestApi(mvc, objectMapper);
        customer = api.register("CUSTOMER", "Ali Khan").token();
    }

    @Test
    void springClientErrorsKeepTheirStatusInsteadOf500() throws Exception {
        api.call(get("/api/does-not-exist"), customer, null)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
        api.call(delete("/api/orders"), customer, null)
                .andExpect(status().isMethodNotAllowed());
        mvc.perform(post("/api/orders").header("Authorization", "Bearer " + customer)
                        .contentType(MediaType.TEXT_PLAIN).content("hello"))
                .andExpect(status().isUnsupportedMediaType());
    }

    @Test
    void aStaleOrderUpdateIsRejectedAndReportedAsConflict() throws Exception {
        String owner = api.register("RESTAURANT_OWNER", "Sara Owner").token();
        long restaurantId = api.restaurant(owner, "Lock Test Grill", "");
        long foodId = api.food(owner, restaurantId, "Chicken Tikka", "850.00");
        long orderId = api.placeOrder(customer, foodId, 1);

        Order stale = orderRepository.findById(orderId).orElseThrow(); // detached copy
        api.moveTo(owner, orderId, "ACCEPTED");                          // meanwhile the owner changes the order

        stale.setDeliveryFee(BigDecimal.ONE);
        assertThatThrownBy(() -> orderRepository.save(stale))
                .isInstanceOf(ObjectOptimisticLockingFailureException.class);

        var response = new GlobalExceptionHandler().handleConcurrentUpdate(
                new ObjectOptimisticLockingFailureException(Order.class, orderId), new MockHttpServletRequest());
        assertThat(response.getStatusCode().value()).isEqualTo(409);
    }
}

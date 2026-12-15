package com.fooddelivery.order;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;

import static org.assertj.core.api.Assertions.assertThat;

class OrderStatusTest {

    @ParameterizedTest(name = "{0} -> {1} is allowed")
    @CsvSource({
            "PENDING_PAYMENT, PLACED",
            "PENDING_PAYMENT, CANCELLED",
            "PLACED, ACCEPTED",
            "PLACED, CANCELLED",
            "ACCEPTED, PREPARING",
            "ACCEPTED, CANCELLED",
            "PREPARING, OUT_FOR_DELIVERY",
            "OUT_FOR_DELIVERY, DELIVERED",
    })
    void allowedTransitions(OrderStatus from, OrderStatus to) {
        assertThat(from.canMoveTo(to)).isTrue();
    }

    @ParameterizedTest(name = "{0} -> {1} is rejected")
    @CsvSource({
            "PLACED, DELIVERED",        // skipping steps
            "PLACED, PREPARING",
            "ACCEPTED, PLACED",         // going back
            "PREPARING, ACCEPTED",
            "PREPARING, CANCELLED",     // too late to cancel once cooking
            "OUT_FOR_DELIVERY, CANCELLED",
            "PENDING_PAYMENT, ACCEPTED",
    })
    void rejectedTransitions(OrderStatus from, OrderStatus to) {
        assertThat(from.canMoveTo(to)).isFalse();
    }

    @ParameterizedTest(name = "{0} is final")
    @EnumSource(value = OrderStatus.class, names = {"DELIVERED", "CANCELLED"})
    void finalStatusesCannotChange(OrderStatus finalStatus) {
        for (OrderStatus next : OrderStatus.values()) {
            assertThat(finalStatus.canMoveTo(next)).isFalse();
        }
    }
}

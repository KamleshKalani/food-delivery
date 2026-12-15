package com.fooddelivery.order;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    /** Restaurants do not see card orders until they are paid. */
    List<Order> findByRestaurantIdAndStatusNotOrderByCreatedAtDesc(Long restaurantId, OrderStatus excluded);

    List<Order> findAllByOrderByCreatedAtDesc();
}

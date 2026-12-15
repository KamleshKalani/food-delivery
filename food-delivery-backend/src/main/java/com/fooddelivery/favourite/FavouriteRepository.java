package com.fooddelivery.favourite;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface FavouriteRepository extends JpaRepository<Favourite, Long> {

    boolean existsByCustomerIdAndRestaurantId(Long customerId, Long restaurantId);

    long deleteByCustomerIdAndRestaurantId(Long customerId, Long restaurantId);

    /** Newest first, with restaurant and owner loaded in the same query. */
    @EntityGraph(attributePaths = {"restaurant", "restaurant.owner"})
    List<Favourite> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    @Query("select f.restaurant.id from Favourite f where f.customer.id = :customerId")
    List<Long> findRestaurantIds(Long customerId);
}

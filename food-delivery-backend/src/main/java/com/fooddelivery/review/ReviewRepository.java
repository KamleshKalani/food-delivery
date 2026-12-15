package com.fooddelivery.review;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    boolean existsByOrderId(Long orderId);

    Optional<Review> findByOrderId(Long orderId);

    List<Review> findByOrderIdIn(Collection<Long> orderIds);

    Page<Review> findByRestaurantId(Long restaurantId, Pageable pageable);

    /** [average, count] for one restaurant. */
    @Query("select coalesce(avg(r.rating), 0), count(r) from Review r where r.restaurant.id = :restaurantId")
    List<Object[]> statsFor(Long restaurantId);
}

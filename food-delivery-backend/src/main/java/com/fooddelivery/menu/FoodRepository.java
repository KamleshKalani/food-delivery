package com.fooddelivery.menu;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FoodRepository extends JpaRepository<Food, Long> {

    Optional<Food> findByIdAndDeletedFalse(Long id);

    List<Food> findByRestaurantIdAndDeletedFalseOrderByName(Long restaurantId);

    List<Food> findByRestaurantIdAndAvailableTrueAndDeletedFalseOrderByName(Long restaurantId);

    @Modifying
    @Query("update Food f set f.category = null where f.category.id = :categoryId")
    void clearCategory(@Param("categoryId") Long categoryId);
}

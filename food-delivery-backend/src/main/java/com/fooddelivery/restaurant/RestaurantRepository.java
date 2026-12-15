package com.fooddelivery.restaurant;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface RestaurantRepository extends JpaRepository<Restaurant, Long>, JpaSpecificationExecutor<Restaurant> {

    List<Restaurant> findByOwnerIdOrderByName(Long ownerId);

    List<Restaurant> findAllByOrderByName();

    @Query("""
            select r from Restaurant r
            where lower(r.name) like lower(concat('%', :q, '%'))
               or lower(r.cuisineType) like lower(concat('%', :q, '%'))
               or lower(r.address.city) like lower(concat('%', :q, '%'))
            order by r.name
            """)
    List<Restaurant> search(@Param("q") String q);

    /** Rows of [cuisine, count]. Spelling variants ("BBQ", "bbq ") are merged by the service. */
    @Query("""
            select trim(r.cuisineType), count(r) from Restaurant r
            where r.cuisineType is not null and trim(r.cuisineType) <> ''
            group by trim(r.cuisineType)
            """)
    List<Object[]> countByCuisine();

    /** Rows of [city, count]. */
    @Query("""
            select trim(r.address.city), count(r) from Restaurant r
            where r.address.city is not null and trim(r.address.city) <> ''
            group by trim(r.address.city)
            """)
    List<Object[]> countByCity();

    long countByOpenTrue();

    @Query("select count(r) from Restaurant r where r.deliveryFee = 0")
    long countFreeDelivery();

    /** Null when no restaurant is open. */
    @Query("select min(r.deliveryMinutes) from Restaurant r where r.open = true")
    Integer fastestOpenDeliveryMinutes();
}

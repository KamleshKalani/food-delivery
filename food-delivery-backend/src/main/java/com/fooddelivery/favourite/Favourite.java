package com.fooddelivery.favourite;

import com.fooddelivery.common.BaseEntity;
import com.fooddelivery.restaurant.Restaurant;
import com.fooddelivery.user.User;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A restaurant a customer saved. One row per customer and restaurant. */
@Entity
@Table(name = "favourites", uniqueConstraints = @UniqueConstraint(name = "uk_favourite_customer_restaurant",
        columnNames = {"customer_id", "restaurant_id"}))
@Getter
@Setter
@NoArgsConstructor
public class Favourite extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "restaurant_id", nullable = false)
    private Restaurant restaurant;
}

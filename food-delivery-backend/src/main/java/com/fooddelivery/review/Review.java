package com.fooddelivery.review;

import com.fooddelivery.common.BaseEntity;
import com.fooddelivery.order.Order;
import com.fooddelivery.restaurant.Restaurant;
import com.fooddelivery.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A customer's rating of one delivered order. The unique order_id allows one review per order. */
@Entity
@Table(name = "reviews", indexes = @Index(name = "idx_review_restaurant", columnList = "restaurant_id, created_at"))
@Getter
@Setter
@NoArgsConstructor
public class Review extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false, unique = true)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "restaurant_id", nullable = false)
    private Restaurant restaurant;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    /** 1 to 5 stars. */
    @Column(nullable = false)
    private int rating;

    @Column(length = 500)
    private String comment;
}

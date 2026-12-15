package com.fooddelivery.restaurant;

import com.fooddelivery.common.Address;
import com.fooddelivery.common.BaseEntity;
import com.fooddelivery.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;

import java.math.BigDecimal;

@Entity
@Table(name = "restaurants")
@Getter
@Setter
@NoArgsConstructor
public class Restaurant extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 1000)
    private String description;

    @Column(length = 60)
    private String cuisineType;

    @Column(length = 20)
    private String phone;

    private String imageUrl;

    @Embedded
    private Address address;

    @Column(nullable = false)
    private boolean open = true;

    // Column defaults let ddl-auto add these NOT NULL columns to a table that already has restaurants.

    /** The owner's estimate from order to door. */
    @Column(nullable = false)
    @ColumnDefault("30")
    private int deliveryMinutes = DEFAULT_DELIVERY_MINUTES;

    @Column(nullable = false, precision = 10, scale = 2)
    @ColumnDefault("0")
    private BigDecimal deliveryFee = BigDecimal.ZERO;

    /** Smallest food subtotal (before the delivery fee) the restaurant accepts. */
    @Column(nullable = false, precision = 10, scale = 2)
    @ColumnDefault("0")
    private BigDecimal minimumOrder = BigDecimal.ZERO;

    /** Kept in step with the reviews table by ReviewService, so lists can sort by rating cheaply. */
    @Column(nullable = false)
    @ColumnDefault("0")
    private double ratingAverage;

    @Column(nullable = false)
    @ColumnDefault("0")
    private int ratingCount;

    public static final int DEFAULT_DELIVERY_MINUTES = 30;

    /**
     * Below the minimum order the customer is not blocked: the shortfall is charged as a small order fee,
     * so the restaurant still receives the minimum and the customer does not have to buy food they do not want.
     */
    public BigDecimal smallOrderFee(BigDecimal subtotal) {
        return minimumOrder.subtract(subtotal).max(BigDecimal.ZERO);
    }
}

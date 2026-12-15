package com.fooddelivery.order;

import com.fooddelivery.common.Address;
import com.fooddelivery.common.BaseEntity;
import com.fooddelivery.restaurant.Restaurant;
import com.fooddelivery.user.User;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.AttributeOverrides;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.ColumnDefault;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders") // "order" is a reserved SQL word
@Getter
@Setter
@NoArgsConstructor
public class Order extends BaseEntity {

    /** Optimistic lock: two requests changing the same row at once cannot silently overwrite each other. */
    @Version
    @Column(nullable = false)
    @ColumnDefault("0")
    private Long version;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "restaurant_id", nullable = false)
    private Restaurant restaurant;

    /** Change it with {@link #changeStatus} so the history stays complete. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Setter(AccessLevel.NONE)
    private OrderStatus status = OrderStatus.PLACED;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal totalAmount;

    // Column defaults let ddl-auto add these NOT NULL columns to a table that already has orders.
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @ColumnDefault("'CASH_ON_DELIVERY'")
    private PaymentMethod paymentMethod = PaymentMethod.CASH_ON_DELIVERY;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @ColumnDefault("'PENDING'")
    private PaymentStatus paymentStatus = PaymentStatus.PENDING;

    /** Copied from the restaurant at checkout. totalAmount = food subtotal + deliveryFee + smallOrderFee. */
    @Column(nullable = false, precision = 10, scale = 2)
    @ColumnDefault("0")
    private BigDecimal deliveryFee = BigDecimal.ZERO;

    /** The shortfall to the restaurant's minimum order, charged instead of refusing the order. */
    @Column(nullable = false, precision = 10, scale = 2)
    @ColumnDefault("0")
    private BigDecimal smallOrderFee = BigDecimal.ZERO;

    /** The restaurant's delivery estimate when the order was placed. Null for orders from before this existed. */
    private Integer estimatedDeliveryMinutes;

    /** Copied at checkout, so later address changes do not rewrite old orders. */
    @Embedded
    @AttributeOverrides({
            @AttributeOverride(name = "street", column = @Column(name = "delivery_street", length = 200)),
            @AttributeOverride(name = "city", column = @Column(name = "delivery_city", length = 100)),
            @AttributeOverride(name = "postalCode", column = @Column(name = "delivery_postal_code", length = 20))
    })
    private Address deliveryAddress;

    // BatchSize loads these collections for a whole page of orders in a few queries instead of one per order.
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @BatchSize(size = 50)
    private List<OrderItem> items = new ArrayList<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("changedAt ASC, id ASC")
    @BatchSize(size = 50)
    @Setter(AccessLevel.NONE)
    private List<OrderStatusChange> statusHistory = new ArrayList<>();

    /** Moves the order to a new status and records when it happened. */
    public void changeStatus(OrderStatus next) {
        this.status = next;
        statusHistory.add(new OrderStatusChange(this, next, Instant.now()));
    }
}

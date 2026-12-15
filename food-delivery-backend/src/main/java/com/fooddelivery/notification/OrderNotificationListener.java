package com.fooddelivery.notification;

import com.fooddelivery.order.Order;
import com.fooddelivery.order.OrderRepository;
import com.fooddelivery.order.OrderStatus;
import com.fooddelivery.order.PaymentStatus;
import com.fooddelivery.order.dto.OrderResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.util.Locale;
import java.util.Map;

/**
 * Pushes order changes to the customer and the restaurant owner over WebSocket.
 * Runs after commit, so clients never hear about a change that was rolled back.
 * Each user only receives messages on their own queue (/user/queue/orders).
 */
@Slf4j
@Component
public class OrderNotificationListener {

    public static final String QUEUE = "/queue/orders";

    private static final Map<OrderStatus, String> LABELS = Map.of(
            OrderStatus.PENDING_PAYMENT, "awaiting payment",
            OrderStatus.PLACED, "placed",
            OrderStatus.ACCEPTED, "accepted by the restaurant",
            OrderStatus.PREPARING, "being prepared",
            OrderStatus.OUT_FOR_DELIVERY, "out for delivery",
            OrderStatus.DELIVERED, "delivered",
            OrderStatus.CANCELLED, "cancelled");

    private final SimpMessagingTemplate messaging;
    private final OrderRepository orderRepository;
    private final TransactionTemplate readOnlyTx;

    public OrderNotificationListener(SimpMessagingTemplate messaging, OrderRepository orderRepository,
                                     PlatformTransactionManager txManager) {
        this.messaging = messaging;
        this.orderRepository = orderRepository;
        // After commit the original transaction is finished, so lazy loading needs a new one.
        this.readOnlyTx = new TransactionTemplate(txManager);
        this.readOnlyTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.readOnlyTx.setReadOnly(true);
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderChanged(OrderChangedEvent event) {
        try {
            readOnlyTx.executeWithoutResult(status -> orderRepository.findById(event.orderId())
                    .ifPresent(order -> send(order, event)));
        } catch (RuntimeException e) {
            // A failed notification must never break the request that changed the order.
            log.warn("Could not send notification for order {}: {}", event.orderId(), e.getMessage());
        }
    }

    private void send(Order order, OrderChangedEvent event) {
        OrderResponse dto = OrderResponse.from(order);
        // The customer's copy says whether they can rate it. A delivered order never changes again,
        // so it cannot have a review yet when this event fires.
        OrderResponse customerDto = OrderResponse.forCustomer(order, null);
        String customer = order.getCustomer().getEmail();
        String owner = order.getRestaurant().getOwner().getEmail();
        long id = order.getId();

        switch (event.change()) {
            case PLACED -> {
                push(customer, OrderNotification.ORDER_UPDATED,
                        "Order #" + id + " sent to " + order.getRestaurant().getName(), customerDto);
                push(owner, OrderNotification.NEW_ORDER,
                        "New order #" + id + " from " + order.getCustomer().getFullName() + " · " + price(order.getTotalAmount()), dto);
            }
            case STATUS_CHANGED -> {
                push(customer, OrderNotification.ORDER_UPDATED, customerStatusMessage(order), customerDto);
                if (event.notifyRestaurant()) {
                    push(owner, OrderNotification.ORDER_UPDATED, null, dto); // keeps other open tabs in sync
                }
            }
            case CANCELLED_BY_CUSTOMER -> {
                push(customer, OrderNotification.ORDER_UPDATED, null, customerDto);
                if (event.notifyRestaurant()) {
                    push(owner, OrderNotification.ORDER_UPDATED, "Order #" + id + " was cancelled by the customer", dto);
                }
            }
            case PAYMENT_FAILED -> push(customer, OrderNotification.ORDER_UPDATED,
                    "Payment for order #" + id + " did not go through. You can pay again from the order page.", customerDto);
        }
    }

    private static String customerStatusMessage(Order order) {
        String msg = "Order #" + order.getId() + " is " + LABELS.get(order.getStatus());
        if (order.getStatus() == OrderStatus.CANCELLED && order.getPaymentStatus() == PaymentStatus.REFUNDED) {
            msg += ". Your card payment was refunded";
        }
        return msg;
    }

    private void push(String email, String type, String message, OrderResponse order) {
        messaging.convertAndSendToUser(email, QUEUE, new OrderNotification(type, message, order));
    }

    private static String price(BigDecimal amount) {
        return "Rs " + NumberFormat.getNumberInstance(Locale.US).format(amount);
    }
}

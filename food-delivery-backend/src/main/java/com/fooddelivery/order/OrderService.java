package com.fooddelivery.order;

import com.fooddelivery.cart.Cart;
import com.fooddelivery.cart.CartItem;
import com.fooddelivery.cart.CartRepository;
import com.fooddelivery.common.exception.BadRequestException;
import com.fooddelivery.common.exception.ResourceNotFoundException;
import com.fooddelivery.menu.Food;
import com.fooddelivery.order.dto.OrderResponse;
import com.fooddelivery.notification.OrderChangedEvent;
import com.fooddelivery.order.dto.PlaceOrderRequest;
import com.fooddelivery.payment.PaymentService;
import com.fooddelivery.restaurant.Restaurant;
import com.fooddelivery.restaurant.RestaurantService;
import com.fooddelivery.review.Review;
import com.fooddelivery.review.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OrderService {

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final RestaurantService restaurantService;
    private final PaymentService paymentService;
    private final ApplicationEventPublisher events;
    private final ReviewRepository reviewRepository;

    // ---------- customer ----------

    /**
     * Turns the customer's cart into an order, copying names and prices, then empties the cart.
     * Cash orders go straight to PLACED. Card orders wait in PENDING_PAYMENT until Stripe confirms payment.
     */
    @Transactional
    public OrderResponse placeOrder(Long customerId, PlaceOrderRequest req) {
        Cart cart = cartRepository.findByCustomerId(customerId)
                .filter(c -> !c.getItems().isEmpty())
                .orElseThrow(() -> new BadRequestException("Your cart is empty"));

        Restaurant restaurant = cart.getRestaurant();
        if (!restaurant.isOpen()) {
            throw new BadRequestException("This restaurant is closed right now");
        }
        PaymentMethod method = req.paymentMethodOrDefault();
        if (method == PaymentMethod.CARD && !paymentService.cardPaymentsEnabled()) {
            throw new BadRequestException("Card payments are not available right now");
        }

        Order order = new Order();
        order.setCustomer(cart.getCustomer());
        order.setRestaurant(restaurant);
        order.setPaymentMethod(method);
        order.setPaymentStatus(PaymentStatus.PENDING);
        order.changeStatus(method == PaymentMethod.CARD ? OrderStatus.PENDING_PAYMENT : OrderStatus.PLACED);
        order.setDeliveryAddress(req.deliveryAddress().toEntity());

        BigDecimal total = BigDecimal.ZERO;
        for (CartItem ci : cart.getItems()) {
            Food food = ci.getFood();
            if (food.isDeleted() || !food.isAvailable()) {
                throw new BadRequestException(food.getName() + " is no longer available. Remove it from your cart.");
            }
            OrderItem oi = new OrderItem();
            oi.setOrder(order);
            oi.setFood(food);
            oi.setFoodName(food.getName());
            oi.setUnitPrice(food.getPrice());
            oi.setFoodImageUrl(food.getImageUrl());
            oi.setQuantity(ci.getQuantity());
            order.getItems().add(oi);
            total = total.add(food.getPrice().multiply(BigDecimal.valueOf(ci.getQuantity())));
        }
        BigDecimal smallOrderFee = restaurant.smallOrderFee(total);
        order.setDeliveryFee(restaurant.getDeliveryFee());
        order.setSmallOrderFee(smallOrderFee);
        order.setEstimatedDeliveryMinutes(restaurant.getDeliveryMinutes());
        order.setTotalAmount(total.add(restaurant.getDeliveryFee()).add(smallOrderFee));
        orderRepository.save(order);

        cart.getItems().clear();
        cart.setRestaurant(null);

        if (order.getStatus() == OrderStatus.PLACED) {
            events.publishEvent(new OrderChangedEvent(order.getId(), OrderChangedEvent.Change.PLACED, true));
        }
        return OrderResponse.from(order);
    }

    public List<OrderResponse> listForCustomer(Long customerId) {
        List<Order> orders = orderRepository.findByCustomerIdOrderByCreatedAtDesc(customerId);
        // One query for all reviews instead of one per order.
        Map<Long, Review> reviews = reviewRepository.findByOrderIdIn(orders.stream().map(Order::getId).toList()).stream()
                .collect(Collectors.toMap(r -> r.getOrder().getId(), Function.identity()));
        return orders.stream().map(o -> OrderResponse.forCustomer(o, reviews.get(o.getId()))).toList();
    }

    public OrderResponse getForCustomer(Long orderId, Long customerId) {
        Order order = getCustomerOrder(orderId, customerId);
        return OrderResponse.forCustomer(order, reviewRepository.findByOrderId(orderId).orElse(null));
    }

    /** A customer may cancel only before the restaurant accepts the order. Paid card orders are refunded. */
    @Transactional
    public OrderResponse cancelByCustomer(Long orderId, Long customerId) {
        Order order = getCustomerOrder(orderId, customerId);
        if (order.getStatus() != OrderStatus.PLACED && order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            throw new BadRequestException("Order can no longer be cancelled (status: " + order.getStatus() + ")");
        }
        boolean restaurantKnew = order.getStatus() == OrderStatus.PLACED; // unpaid card orders were never shown
        order.changeStatus(OrderStatus.CANCELLED);
        paymentService.refundIfPaid(order);
        events.publishEvent(new OrderChangedEvent(order.getId(), OrderChangedEvent.Change.CANCELLED_BY_CUSTOMER, restaurantKnew));
        return OrderResponse.forCustomer(order, null);
    }

    // ---------- restaurant owner ----------

    public List<OrderResponse> listForRestaurant(Long restaurantId, Long ownerId) {
        restaurantService.getOwned(restaurantId, ownerId);
        return orderRepository.findByRestaurantIdAndStatusNotOrderByCreatedAtDesc(restaurantId, OrderStatus.PENDING_PAYMENT)
                .stream()
                .map(OrderResponse::from).toList();
    }

    @Transactional
    public OrderResponse updateStatus(Long orderId, Long ownerId, OrderStatus next) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        if (!order.getRestaurant().getOwner().getId().equals(ownerId)) {
            throw new AccessDeniedException("Not your restaurant's order");
        }
        // Only Stripe moves an order out of PENDING_PAYMENT.
        if (order.getStatus() == OrderStatus.PENDING_PAYMENT) {
            throw new ResourceNotFoundException("Order not found");
        }
        if (!order.getStatus().canMoveTo(next)) {
            throw new BadRequestException("Cannot change status from " + order.getStatus() + " to " + next);
        }
        order.changeStatus(next);
        if (next == OrderStatus.CANCELLED) {
            paymentService.refundIfPaid(order);
        } else if (next == OrderStatus.DELIVERED && order.getPaymentMethod() == PaymentMethod.CASH_ON_DELIVERY) {
            order.setPaymentStatus(PaymentStatus.PAID); // cash collected by the rider
        }
        events.publishEvent(new OrderChangedEvent(order.getId(), OrderChangedEvent.Change.STATUS_CHANGED, true));
        return OrderResponse.from(order);
    }

    // ---------- admin ----------

    public List<OrderResponse> listAll() {
        return orderRepository.findAllByOrderByCreatedAtDesc().stream().map(OrderResponse::from).toList();
    }

    // ---------- helpers ----------

    /** Returns 404 (not 403) for other customers' orders so order ids cannot be probed. */
    private Order getCustomerOrder(Long orderId, Long customerId) {
        return orderRepository.findById(orderId)
                .filter(o -> o.getCustomer().getId().equals(customerId))
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
    }
}

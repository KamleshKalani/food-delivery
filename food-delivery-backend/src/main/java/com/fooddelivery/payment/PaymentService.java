package com.fooddelivery.payment;

import com.fooddelivery.common.exception.BadRequestException;
import com.fooddelivery.common.exception.ResourceNotFoundException;
import com.fooddelivery.notification.OrderChangedEvent;
import com.fooddelivery.order.Order;
import com.fooddelivery.order.OrderRepository;
import com.fooddelivery.order.OrderStatus;
import com.fooddelivery.order.PaymentMethod;
import com.fooddelivery.order.PaymentStatus;
import com.fooddelivery.order.dto.OrderResponse;
import com.fooddelivery.payment.dto.CheckoutSessionResponse;
import com.fooddelivery.payment.dto.PaymentConfigResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    private static final Set<String> PAID_EVENTS =
            Set.of("checkout.session.completed", "checkout.session.async_payment_succeeded");
    private static final Set<String> FAILED_EVENTS =
            Set.of("checkout.session.expired", "checkout.session.async_payment_failed");

    private final PaymentGateway gateway;
    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final ApplicationEventPublisher events;

    @Value("${app.payment.currency:pkr}")
    private String currency;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    public PaymentConfigResponse config() {
        return new PaymentConfigResponse(gateway.isEnabled(), currency.toUpperCase());
    }

    public boolean cardPaymentsEnabled() {
        return gateway.isEnabled();
    }

    /**
     * Creates a Stripe Checkout session for an unpaid card order and returns the page to redirect to.
     * Only one session per order can be paid: earlier sessions are checked first and closed if still open,
     * so a customer with two tabs cannot pay twice.
     */
    @Transactional
    public CheckoutSessionResponse startCheckout(Long orderId, Long customerId) {
        Order order = orderRepository.findById(orderId)
                .filter(o -> o.getCustomer().getId().equals(customerId))
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        if (order.getPaymentMethod() != PaymentMethod.CARD || order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            throw new BadRequestException("This order does not need a card payment");
        }

        for (Payment earlier : paymentRepository.findByOrderIdAndStatus(order.getId(), PaymentStatus.PENDING)) {
            sync(earlier);
            if (earlier.getStatus() == PaymentStatus.PENDING) { // still open on Stripe
                gateway.expireSession(earlier.getStripeSessionId());
                earlier.setStatus(PaymentStatus.FAILED);
            }
        }
        if (order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            // An earlier session turned out to be paid: send the customer to the order instead of a new payment page
            return new CheckoutSessionResponse(frontendUrl + "/orders/" + order.getId());
        }

        String successUrl = frontendUrl + "/orders/" + order.getId() + "?payment=success&session_id={CHECKOUT_SESSION_ID}";
        String cancelUrl = frontendUrl + "/orders/" + order.getId() + "?payment=cancelled";
        PaymentGateway.CreatedSession session = gateway.createCheckoutSession(order, currency, successUrl, cancelUrl);

        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setStripeSessionId(session.id());
        payment.setAmount(order.getTotalAmount());
        payment.setCurrency(currency);
        paymentRepository.save(payment);

        return new CheckoutSessionResponse(session.url());
    }

    /**
     * Called by the frontend when Stripe redirects back. Asks Stripe for the real session state,
     * so it works locally without a webhook. Safe to call more than once.
     */
    @Transactional
    public OrderResponse confirm(String sessionId, Long customerId) {
        Payment payment = paymentRepository.findByStripeSessionId(sessionId)
                .filter(p -> p.getOrder().getCustomer().getId().equals(customerId))
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));
        sync(payment);
        return OrderResponse.forCustomer(payment.getOrder(), null); // used right after paying; review details come from GET /api/orders/{id}
    }

    /** Stripe webhook. Unknown sessions are ignored so Stripe does not keep retrying. */
    @Transactional
    public void handleWebhook(String payload, String signature) {
        PaymentGateway.WebhookEvent event = gateway.parseWebhook(payload, signature);
        if (event.sessionId() == null || !(PAID_EVENTS.contains(event.type()) || FAILED_EVENTS.contains(event.type()))) {
            return;
        }
        paymentRepository.findByStripeSessionId(event.sessionId()).ifPresentOrElse(
                this::sync,
                () -> log.info("Ignoring Stripe event {} for unknown session", event.type()));
    }

    /** Refunds a paid card order. Called when a paid order is cancelled. */
    @Transactional
    public void refundIfPaid(Order order) {
        if (order.getPaymentMethod() != PaymentMethod.CARD || order.getPaymentStatus() != PaymentStatus.PAID) {
            return;
        }
        Payment payment = paymentRepository.findFirstByOrderIdAndStatus(order.getId(), PaymentStatus.PAID)
                .orElseThrow(() -> new IllegalStateException("Paid order " + order.getId() + " has no paid payment"));
        gateway.refund(payment.getStripePaymentIntentId());
        payment.setStatus(PaymentStatus.REFUNDED);
        order.setPaymentStatus(PaymentStatus.REFUNDED);
        log.info("Refunded order {}", order.getId());
    }

    /** Brings our payment and order in line with what Stripe says about the session. */
    private void sync(Payment payment) {
        if (payment.getStatus() == PaymentStatus.PAID || payment.getStatus() == PaymentStatus.REFUNDED) {
            return; // already handled
        }
        PaymentGateway.SessionDetails session = gateway.retrieveSession(payment.getStripeSessionId());
        Order order = payment.getOrder();

        if (session.isPaid()) {
            long expected = StripePaymentGateway.toMinorUnits(payment.getAmount());
            if (session.amountTotal() != expected || !payment.getCurrency().equalsIgnoreCase(session.currency())) {
                log.error("Amount mismatch for order {}: expected {} {}, Stripe says {} {}", order.getId(),
                        expected, payment.getCurrency(), session.amountTotal(), session.currency());
                throw new BadRequestException("Payment amount does not match the order. Please contact support.");
            }
            payment.setStripePaymentIntentId(session.paymentIntentId());
            if (order.getPaymentStatus() == PaymentStatus.PAID || order.getPaymentStatus() == PaymentStatus.REFUNDED) {
                // The order was already paid through another session. Never keep a second charge.
                gateway.refund(session.paymentIntentId());
                payment.setStatus(PaymentStatus.REFUNDED);
                log.warn("Order {} was paid twice; refunded the extra payment for session {}", order.getId(), payment.getStripeSessionId());
                return;
            }
            payment.setStatus(PaymentStatus.PAID);
            payment.setPaidAt(Instant.now());
            order.setPaymentStatus(PaymentStatus.PAID);

            if (order.getStatus() == OrderStatus.PENDING_PAYMENT) {
                order.changeStatus(OrderStatus.PLACED); // now the restaurant can see it
                events.publishEvent(new OrderChangedEvent(order.getId(), OrderChangedEvent.Change.PLACED, true));
            } else if (order.getStatus() == OrderStatus.CANCELLED) {
                refundIfPaid(order); // customer cancelled while paying in another tab
                events.publishEvent(new OrderChangedEvent(order.getId(), OrderChangedEvent.Change.STATUS_CHANGED, false));
            }
        } else if (session.isExpired()) {
            payment.setStatus(PaymentStatus.FAILED);
            if (order.getStatus() == OrderStatus.PENDING_PAYMENT) {
                order.setPaymentStatus(PaymentStatus.FAILED);
                events.publishEvent(new OrderChangedEvent(order.getId(), OrderChangedEvent.Change.PAYMENT_FAILED, false));
            }
        }
    }
}

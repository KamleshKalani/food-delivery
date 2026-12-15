package com.fooddelivery.payment;

import com.fooddelivery.order.dto.OrderResponse;
import com.fooddelivery.payment.dto.CheckoutSessionResponse;
import com.fooddelivery.payment.dto.ConfirmPaymentRequest;
import com.fooddelivery.payment.dto.PaymentConfigResponse;
import com.fooddelivery.security.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    /** Public: lets the frontend show or hide the card option. */
    @GetMapping("/api/payments/config")
    public PaymentConfigResponse config() {
        return paymentService.config();
    }

    /** CUSTOMER: start (or retry) paying a card order. */
    @PostMapping("/api/orders/{orderId}/payment")
    public CheckoutSessionResponse startCheckout(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long orderId) {
        return paymentService.startCheckout(orderId, me.id());
    }

    /** CUSTOMER: called after Stripe redirects back to the app. */
    @PostMapping("/api/payments/confirm")
    public OrderResponse confirm(@AuthenticationPrincipal UserPrincipal me,
                                 @Valid @RequestBody ConfirmPaymentRequest request) {
        return paymentService.confirm(request.sessionId(), me.id());
    }

    /** Public, but every call must carry a valid Stripe signature. */
    @PostMapping("/api/payments/webhook")
    public ResponseEntity<Void> webhook(@RequestBody String payload,
                                        @RequestHeader(value = "Stripe-Signature", required = false) String signature) {
        paymentService.handleWebhook(payload, signature == null ? "" : signature);
        return ResponseEntity.ok().build();
    }
}

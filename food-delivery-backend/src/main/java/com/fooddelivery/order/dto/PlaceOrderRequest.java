package com.fooddelivery.order.dto;

import com.fooddelivery.common.AddressDto;
import com.fooddelivery.order.PaymentMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/** paymentMethod is optional and defaults to CASH_ON_DELIVERY. */
public record PlaceOrderRequest(@NotNull @Valid AddressDto deliveryAddress, PaymentMethod paymentMethod) {

    public PaymentMethod paymentMethodOrDefault() {
        return paymentMethod == null ? PaymentMethod.CASH_ON_DELIVERY : paymentMethod;
    }
}

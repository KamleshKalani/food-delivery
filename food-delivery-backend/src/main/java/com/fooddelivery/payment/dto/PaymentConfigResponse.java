package com.fooddelivery.payment.dto;

public record PaymentConfigResponse(boolean cardEnabled, String currency) {
}

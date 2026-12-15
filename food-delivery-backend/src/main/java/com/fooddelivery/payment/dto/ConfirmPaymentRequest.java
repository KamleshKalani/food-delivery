package com.fooddelivery.payment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ConfirmPaymentRequest(@NotBlank @Size(max = 255) String sessionId) {
}

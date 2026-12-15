package com.fooddelivery.payment;

/** The payment provider rejected a request or could not be reached. Mapped to 502 Bad Gateway. */
public class PaymentException extends RuntimeException {
    public PaymentException(String message, Throwable cause) {
        super(message, cause);
    }
}

package com.fooddelivery.cart.dto;

import java.math.BigDecimal;
import java.util.List;

public record CartResponse(
        Long restaurantId,
        String restaurantName,
        List<Item> items,
        int totalQuantity,
        /** Food only. */
        BigDecimal subtotal,
        BigDecimal deliveryFee,
        /** Charged when the subtotal is below the minimum order: the shortfall. 0 otherwise. */
        BigDecimal smallOrderFee,
        /** What the customer pays: subtotal + delivery fee + small order fee. */
        BigDecimal total,
        BigDecimal minimumOrder,
        /** How much more food would remove the small order fee (same as smallOrderFee). */
        BigDecimal amountToMinimum,
        Integer deliveryMinutes
) {
    public record Item(
            Long id,
            Long foodId,
            String foodName,
            String imageUrl,
            BigDecimal unitPrice,
            int quantity,
            BigDecimal lineTotal,
            boolean available
    ) {
    }

    public static CartResponse empty() {
        return new CartResponse(null, null, List.of(), 0, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO,
                BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, null);
    }
}

package com.fooddelivery.cart;

import com.fooddelivery.cart.dto.AddCartItemRequest;
import com.fooddelivery.cart.dto.CartResponse;
import com.fooddelivery.cart.dto.UpdateCartItemRequest;
import com.fooddelivery.security.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** CUSTOMER only (SecurityConfig: /api/cart/**). */
@RestController
@RequestMapping("/api/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartService cartService;

    @GetMapping
    public CartResponse get(@AuthenticationPrincipal UserPrincipal me) {
        return cartService.getCart(me.id());
    }

    @PostMapping("/items")
    public CartResponse add(@AuthenticationPrincipal UserPrincipal me, @Valid @RequestBody AddCartItemRequest request) {
        return cartService.addItem(me.id(), request);
    }

    @PutMapping("/items/{itemId}")
    public CartResponse update(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long itemId,
                               @Valid @RequestBody UpdateCartItemRequest request) {
        return cartService.updateItem(me.id(), itemId, request.quantity());
    }

    @DeleteMapping("/items/{itemId}")
    public CartResponse remove(@AuthenticationPrincipal UserPrincipal me, @PathVariable Long itemId) {
        return cartService.removeItem(me.id(), itemId);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void clear(@AuthenticationPrincipal UserPrincipal me) {
        cartService.clear(me.id());
    }
}

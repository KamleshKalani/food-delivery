package com.fooddelivery.cart;

import com.fooddelivery.cart.dto.AddCartItemRequest;
import com.fooddelivery.cart.dto.CartLimits;
import com.fooddelivery.cart.dto.CartResponse;
import com.fooddelivery.common.exception.BadRequestException;
import com.fooddelivery.common.exception.ConflictException;
import com.fooddelivery.common.exception.ResourceNotFoundException;
import com.fooddelivery.menu.Food;
import com.fooddelivery.menu.FoodRepository;
import com.fooddelivery.restaurant.Restaurant;
import com.fooddelivery.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final FoodRepository foodRepository;
    private final UserRepository userRepository;

    public CartResponse getCart(Long customerId) {
        return cartRepository.findByCustomerId(customerId)
                .map(CartService::toResponse)
                .orElseGet(CartResponse::empty);
    }

    @Transactional
    public CartResponse addItem(Long customerId, AddCartItemRequest req) {
        Food food = foodRepository.findByIdAndDeletedFalse(req.foodId())
                .orElseThrow(() -> new ResourceNotFoundException("Food not found"));
        if (!food.isAvailable()) {
            throw new BadRequestException(food.getName() + " is not available right now");
        }
        if (!food.getRestaurant().isOpen()) {
            throw new BadRequestException("This restaurant is closed right now");
        }

        Cart cart = cartRepository.findByCustomerId(customerId)
                .orElseGet(() -> cartRepository.save(newCart(customerId)));

        // One restaurant per cart: the usual food-delivery rule.
        if (!cart.getItems().isEmpty() && !cart.getRestaurant().getId().equals(food.getRestaurant().getId())) {
            throw new ConflictException("Your cart has food from another restaurant. Clear the cart first.");
        }
        cart.setRestaurant(food.getRestaurant());

        CartItem item = cart.getItems().stream()
                .filter(i -> i.getFood().getId().equals(food.getId()))
                .findFirst()
                .orElse(null);
        if (item == null) {
            item = new CartItem();
            item.setCart(cart);
            item.setFood(food);
            item.setQuantity(req.quantity());
            cart.getItems().add(cartItemRepository.save(item)); // persist now so the response has the item id
        } else {
            int newQty = item.getQuantity() + req.quantity();
            if (newQty > CartLimits.MAX_QUANTITY) {
                throw new BadRequestException("Maximum quantity per dish is " + CartLimits.MAX_QUANTITY);
            }
            item.setQuantity(newQty);
        }
        return toResponse(cart);
    }

    @Transactional
    public CartResponse updateItem(Long customerId, Long itemId, int quantity) {
        Cart cart = getExistingCart(customerId);
        findItem(cart, itemId).setQuantity(quantity);
        return toResponse(cart);
    }

    @Transactional
    public CartResponse removeItem(Long customerId, Long itemId) {
        Cart cart = getExistingCart(customerId);
        cart.getItems().remove(findItem(cart, itemId));
        if (cart.getItems().isEmpty()) {
            cart.setRestaurant(null);
        }
        return toResponse(cart);
    }

    @Transactional
    public void clear(Long customerId) {
        cartRepository.findByCustomerId(customerId).ifPresent(cart -> {
            cart.getItems().clear();
            cart.setRestaurant(null);
        });
    }

    private Cart newCart(Long customerId) {
        Cart cart = new Cart();
        cart.setCustomer(userRepository.getReferenceById(customerId));
        return cart;
    }

    private Cart getExistingCart(Long customerId) {
        return cartRepository.findByCustomerId(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found"));
    }

    private static CartItem findItem(Cart cart, Long itemId) {
        return cart.getItems().stream()
                .filter(i -> i.getId() != null && i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found"));
    }

    private static CartResponse toResponse(Cart cart) {
        if (cart.getItems().isEmpty()) {
            return CartResponse.empty();
        }
        List<CartResponse.Item> items = cart.getItems().stream().map(i -> {
            Food f = i.getFood();
            BigDecimal line = f.getPrice().multiply(BigDecimal.valueOf(i.getQuantity()));
            return new CartResponse.Item(i.getId(), f.getId(), f.getName(), f.getImageUrl(), f.getPrice(),
                    i.getQuantity(), line, f.isAvailable() && !f.isDeleted());
        }).toList();
        Restaurant r = cart.getRestaurant();
        BigDecimal subtotal = items.stream().map(CartResponse.Item::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        int qty = items.stream().mapToInt(CartResponse.Item::quantity).sum();
        BigDecimal smallOrderFee = r.smallOrderFee(subtotal);
        return new CartResponse(r.getId(), r.getName(), items, qty, subtotal, r.getDeliveryFee(), smallOrderFee,
                subtotal.add(r.getDeliveryFee()).add(smallOrderFee), r.getMinimumOrder(), smallOrderFee, r.getDeliveryMinutes());
    }
}

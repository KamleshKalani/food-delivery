package com.fooddelivery.favourite;

import com.fooddelivery.restaurant.RestaurantService;
import com.fooddelivery.restaurant.dto.RestaurantResponse;
import com.fooddelivery.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FavouriteService {

    private final FavouriteRepository favouriteRepository;
    private final RestaurantService restaurantService;
    private final UserRepository userRepository;

    public List<RestaurantResponse> list(Long customerId) {
        return favouriteRepository.findByCustomerIdOrderByCreatedAtDesc(customerId).stream()
                .map(f -> RestaurantResponse.from(f.getRestaurant())).toList();
    }

    public List<Long> ids(Long customerId) {
        return favouriteRepository.findRestaurantIds(customerId);
    }

    /** Saving twice is fine: the second call changes nothing. */
    @Transactional
    public void add(Long customerId, Long restaurantId) {
        var restaurant = restaurantService.getOrThrow(restaurantId);
        if (favouriteRepository.existsByCustomerIdAndRestaurantId(customerId, restaurantId)) {
            return;
        }
        Favourite f = new Favourite();
        f.setCustomer(userRepository.getReferenceById(customerId));
        f.setRestaurant(restaurant);
        // If another request saves it at the same moment, the unique key fails and the client gets 409.
        favouriteRepository.save(f);
    }

    /** Removing something that is not saved is fine too. */
    @Transactional
    public void remove(Long customerId, Long restaurantId) {
        favouriteRepository.deleteByCustomerIdAndRestaurantId(customerId, restaurantId);
    }
}

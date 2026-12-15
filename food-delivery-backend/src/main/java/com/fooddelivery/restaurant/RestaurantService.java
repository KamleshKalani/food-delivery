package com.fooddelivery.restaurant;

import com.fooddelivery.common.PageResponse;
import com.fooddelivery.common.exception.ResourceNotFoundException;
import com.fooddelivery.restaurant.dto.RestaurantFilters;
import com.fooddelivery.restaurant.dto.RestaurantRequest;
import com.fooddelivery.restaurant.dto.RestaurantResponse;
import com.fooddelivery.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RestaurantService {

    private final RestaurantRepository restaurantRepository;
    private final UserRepository userRepository;

    public List<RestaurantResponse> search(String q) {
        List<Restaurant> result = StringUtils.hasText(q)
                ? restaurantRepository.search(q.trim())
                : restaurantRepository.findAllByOrderByName();
        return result.stream().map(RestaurantResponse::from).toList();
    }

    public static final int DEFAULT_PAGE_SIZE = 9;
    public static final int MAX_PAGE_SIZE = 30;

    /** Filtered, sorted and paged list for the restaurants page. Out-of-range paging values are clamped. */
    public PageResponse<RestaurantResponse> searchPage(RestaurantSearchCriteria criteria, RestaurantSort sort,
                                                       int page, int size) {
        int safeSize = size < 1 ? DEFAULT_PAGE_SIZE : Math.min(size, MAX_PAGE_SIZE);
        PageRequest pageable = PageRequest.of(Math.max(page, 0), safeSize, sort.toSort());
        return PageResponse.of(restaurantRepository.findAll(RestaurantSpecifications.matching(criteria), pageable),
                RestaurantResponse::from);
    }

    public RestaurantFilters filters() {
        return new RestaurantFilters(
                merge(restaurantRepository.countByCuisine()),
                merge(restaurantRepository.countByCity()),
                restaurantRepository.countByOpenTrue(),
                restaurantRepository.count(),
                restaurantRepository.countFreeDelivery(),
                restaurantRepository.fastestOpenDeliveryMinutes());
    }

    /** Merges values that differ only in letter case, keeping the first spelling. Most common first, then A–Z. */
    private static List<RestaurantFilters.Option> merge(List<Object[]> rows) {
        Map<String, RestaurantFilters.Option> byKey = new LinkedHashMap<>();
        for (Object[] row : rows) {
            String name = (String) row[0];
            long count = ((Number) row[1]).longValue();
            byKey.merge(name.toLowerCase(Locale.ROOT), new RestaurantFilters.Option(name, count),
                    (a, b) -> new RestaurantFilters.Option(a.name(), a.count() + b.count()));
        }
        return byKey.values().stream()
                .sorted(Comparator.comparingLong(RestaurantFilters.Option::count).reversed()
                        .thenComparing(RestaurantFilters.Option::name, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    public RestaurantResponse get(Long id) {
        return RestaurantResponse.from(getOrThrow(id));
    }

    public List<RestaurantResponse> listOwned(Long ownerId) {
        return restaurantRepository.findByOwnerIdOrderByName(ownerId).stream()
                .map(RestaurantResponse::from).toList();
    }

    @Transactional
    public RestaurantResponse create(Long ownerId, RestaurantRequest req) {
        Restaurant r = new Restaurant();
        r.setOwner(userRepository.getReferenceById(ownerId));
        apply(r, req);
        return RestaurantResponse.from(restaurantRepository.save(r));
    }

    @Transactional
    public RestaurantResponse update(Long id, Long ownerId, RestaurantRequest req) {
        Restaurant r = getOwned(id, ownerId);
        apply(r, req);
        return RestaurantResponse.from(r);
    }

    @Transactional
    public RestaurantResponse setOpen(Long id, Long ownerId, boolean open) {
        Restaurant r = getOwned(id, ownerId);
        r.setOpen(open);
        return RestaurantResponse.from(r);
    }

    public Restaurant getOrThrow(Long id) {
        return restaurantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Restaurant not found"));
    }

    /** Loads a restaurant and checks that the given user owns it. */
    public Restaurant getOwned(Long id, Long ownerId) {
        Restaurant r = getOrThrow(id);
        if (!r.getOwner().getId().equals(ownerId)) {
            throw new AccessDeniedException("Not your restaurant");
        }
        return r;
    }

    private void apply(Restaurant r, RestaurantRequest req) {
        r.setName(req.name().trim());
        r.setDescription(req.description());
        r.setCuisineType(req.cuisineType());
        r.setPhone(req.phone());
        r.setImageUrl(req.imageUrl());
        r.setAddress(req.address().toEntity());
        r.setDeliveryMinutes(req.deliveryMinutes() == null ? Restaurant.DEFAULT_DELIVERY_MINUTES : req.deliveryMinutes());
        r.setDeliveryFee(req.deliveryFee() == null ? BigDecimal.ZERO : req.deliveryFee());
        r.setMinimumOrder(req.minimumOrder() == null ? BigDecimal.ZERO : req.minimumOrder());
    }
}

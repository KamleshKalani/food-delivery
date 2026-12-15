package com.fooddelivery.menu;

import com.fooddelivery.cart.CartItemRepository;
import com.fooddelivery.common.exception.BadRequestException;
import com.fooddelivery.common.exception.ConflictException;
import com.fooddelivery.common.exception.ResourceNotFoundException;
import com.fooddelivery.menu.dto.CategoryRequest;
import com.fooddelivery.menu.dto.CategoryResponse;
import com.fooddelivery.menu.dto.FoodRequest;
import com.fooddelivery.menu.dto.FoodResponse;
import com.fooddelivery.menu.dto.MenuResponse;
import com.fooddelivery.restaurant.Restaurant;
import com.fooddelivery.restaurant.RestaurantService;
import com.fooddelivery.restaurant.dto.RestaurantResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MenuService {

    private final RestaurantService restaurantService;
    private final CategoryRepository categoryRepository;
    private final FoodRepository foodRepository;
    private final CartItemRepository cartItemRepository;

    // ---------- public ----------

    public MenuResponse getMenu(Long restaurantId) {
        Restaurant restaurant = restaurantService.getOrThrow(restaurantId);
        List<Food> foods = foodRepository.findByRestaurantIdAndAvailableTrueAndDeletedFalseOrderByName(restaurantId);

        Map<Long, MenuResponse.Section> sections = new LinkedHashMap<>();
        for (Category c : categoryRepository.findByRestaurantIdOrderByName(restaurantId)) {
            sections.put(c.getId(), new MenuResponse.Section(c.getId(), c.getName(), new ArrayList<>()));
        }
        List<FoodResponse> other = new ArrayList<>();
        for (Food f : foods) {
            FoodResponse dto = FoodResponse.from(f);
            MenuResponse.Section s = dto.categoryId() == null ? null : sections.get(dto.categoryId());
            if (s != null) {
                s.foods().add(dto);
            } else {
                other.add(dto);
            }
        }

        List<MenuResponse.Section> result = new ArrayList<>(
                sections.values().stream().filter(s -> !s.foods().isEmpty()).toList());
        if (!other.isEmpty()) {
            result.add(new MenuResponse.Section(null, "Other", other));
        }
        return new MenuResponse(RestaurantResponse.from(restaurant), result);
    }

    // ---------- categories (owner) ----------

    public List<CategoryResponse> listCategories(Long restaurantId, Long ownerId) {
        restaurantService.getOwned(restaurantId, ownerId);
        return categoryRepository.findByRestaurantIdOrderByName(restaurantId).stream()
                .map(CategoryResponse::from).toList();
    }

    @Transactional
    public CategoryResponse createCategory(Long restaurantId, Long ownerId, CategoryRequest req) {
        Restaurant restaurant = restaurantService.getOwned(restaurantId, ownerId);
        String name = req.name().trim();
        if (categoryRepository.existsByRestaurantIdAndNameIgnoreCase(restaurantId, name)) {
            throw new ConflictException("Category '" + name + "' already exists");
        }
        Category c = new Category();
        c.setRestaurant(restaurant);
        c.setName(name);
        return CategoryResponse.from(categoryRepository.save(c));
    }

    @Transactional
    public CategoryResponse updateCategory(Long categoryId, Long ownerId, CategoryRequest req) {
        Category c = getOwnedCategory(categoryId, ownerId);
        String name = req.name().trim();
        if (!c.getName().equalsIgnoreCase(name)
                && categoryRepository.existsByRestaurantIdAndNameIgnoreCase(c.getRestaurant().getId(), name)) {
            throw new ConflictException("Category '" + name + "' already exists");
        }
        c.setName(name);
        return CategoryResponse.from(c);
    }

    /** Dishes in the category are kept and move to "Other". */
    @Transactional
    public void deleteCategory(Long categoryId, Long ownerId) {
        Category c = getOwnedCategory(categoryId, ownerId);
        foodRepository.clearCategory(c.getId());
        categoryRepository.delete(c);
    }

    // ---------- foods (owner) ----------

    public List<FoodResponse> listFoods(Long restaurantId, Long ownerId) {
        restaurantService.getOwned(restaurantId, ownerId);
        return foodRepository.findByRestaurantIdAndDeletedFalseOrderByName(restaurantId).stream()
                .map(FoodResponse::from).toList();
    }

    @Transactional
    public FoodResponse createFood(Long restaurantId, Long ownerId, FoodRequest req) {
        Restaurant restaurant = restaurantService.getOwned(restaurantId, ownerId);
        Food f = new Food();
        f.setRestaurant(restaurant);
        apply(f, req);
        return FoodResponse.from(foodRepository.save(f));
    }

    @Transactional
    public FoodResponse updateFood(Long foodId, Long ownerId, FoodRequest req) {
        Food f = getOwnedFood(foodId, ownerId);
        apply(f, req);
        return FoodResponse.from(f);
    }

    @Transactional
    public FoodResponse setAvailability(Long foodId, Long ownerId, boolean available) {
        Food f = getOwnedFood(foodId, ownerId);
        f.setAvailable(available);
        return FoodResponse.from(f);
    }

    /** Soft delete: hides the dish and removes it from customers' carts. Past orders are unchanged. */
    @Transactional
    public void deleteFood(Long foodId, Long ownerId) {
        Food f = getOwnedFood(foodId, ownerId);
        cartItemRepository.deleteByFoodId(f.getId());
        f.setDeleted(true);
        f.setAvailable(false);
    }

    // ---------- helpers ----------

    private void apply(Food f, FoodRequest req) {
        f.setName(req.name().trim());
        f.setDescription(req.description());
        f.setPrice(req.price());
        f.setImageUrl(req.imageUrl());
        f.setVegetarian(Boolean.TRUE.equals(req.vegetarian()));
        if (req.available() != null) {
            f.setAvailable(req.available());
        }
        if (req.categoryId() == null) {
            f.setCategory(null);
        } else {
            Category c = categoryRepository.findById(req.categoryId())
                    .orElseThrow(() -> new BadRequestException("Category not found"));
            if (!Objects.equals(c.getRestaurant().getId(), f.getRestaurant().getId())) {
                throw new BadRequestException("Category belongs to another restaurant");
            }
            f.setCategory(c);
        }
    }

    private Category getOwnedCategory(Long categoryId, Long ownerId) {
        Category c = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
        checkOwner(c.getRestaurant(), ownerId);
        return c;
    }

    private Food getOwnedFood(Long foodId, Long ownerId) {
        Food f = foodRepository.findByIdAndDeletedFalse(foodId)
                .orElseThrow(() -> new ResourceNotFoundException("Food not found"));
        checkOwner(f.getRestaurant(), ownerId);
        return f;
    }

    private static void checkOwner(Restaurant r, Long ownerId) {
        if (!r.getOwner().getId().equals(ownerId)) {
            throw new AccessDeniedException("Not your restaurant");
        }
    }
}

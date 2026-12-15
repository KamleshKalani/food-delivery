package com.fooddelivery.config;

import com.fooddelivery.common.Address;
import com.fooddelivery.menu.Category;
import com.fooddelivery.menu.CategoryRepository;
import com.fooddelivery.menu.Food;
import com.fooddelivery.menu.FoodRepository;
import com.fooddelivery.restaurant.Restaurant;
import com.fooddelivery.restaurant.RestaurantRepository;
import com.fooddelivery.user.Role;
import com.fooddelivery.user.User;
import com.fooddelivery.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

/**
 * Fills an empty database with six sample restaurants and two demo accounts, so the app can be tried right away.
 * No phone numbers (a made-up number could belong to someone) and no fake reviews or ratings.
 * Enabled with DEMO_DATA=true (docker-compose does this). Never runs when restaurants already exist.
 */
@Slf4j
@Component
@ConditionalOnProperty(name = "app.demo-data", havingValue = "true")
@RequiredArgsConstructor
public class DemoDataSeeder implements ApplicationRunner {

    public static final String DEMO_PASSWORD = "Demo@12345";

    private final UserRepository userRepository;
    private final RestaurantRepository restaurantRepository;
    private final CategoryRepository categoryRepository;
    private final FoodRepository foodRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (restaurantRepository.count() > 0) {
            return;
        }
        User owner = user("Sara Ahmed", "owner@demo.fooddash", Role.RESTAURANT_OWNER);
        user("Ali Khan", "customer@demo.fooddash", Role.CUSTOMER);

        // Menu rules: no beef anywhere, and every restaurant has at least one vegetarian dish.
        // Each photo was checked by eye against the dish name.
        Restaurant tikka = restaurant(owner, "Lahore Tikka House", "BBQ",
                "Charcoal tikka, mixed grill and karahi cooked fresh on order.", "MM Alam Road, Gulberg III", "Lahore",
                "1617692855027-33b14f061079", 40, "150", "800");
        Category bbq = category(tikka, "BBQ");
        Category karahi = category(tikka, "Karahi");
        food(tikka, bbq, "Chicken Tikka", "Charcoal-grilled chicken leg and breast, 4 pieces", "850", false, "1599487488170-d11ec9c172f0");
        food(tikka, bbq, "Mixed Grill Platter", "Chicken seekh kabab, chicken boti and grilled vegetables with sauces", "1650", false, "1555939594-58d7cb561ad1");
        food(tikka, bbq, "Paneer Tikka", "Paneer and peppers grilled on a sizzler", "780", true, "1567188040759-fb8a883dc6d8");
        food(tikka, karahi, "Chicken Karahi (half)", "Tomato, ginger and green chilli karahi", "1450", false, "1596797038530-2c107229654b");

        Restaurant burgers = restaurant(owner, "Smash Burger Co.", "Fast Food",
                "Crispy chicken and veggie burgers with loaded fries.", "Khayaban-e-Bukhari, DHA Phase 6", "Karachi",
                "1525059696034-4967a8e1dca2", 25, "99", "0");
        Category b = category(burgers, "Burgers");
        Category sides = category(burgers, "Sides");
        Category shakes = category(burgers, "Drinks");
        food(burgers, b, "Crispy Chicken Burger", "Fried chicken fillet, slaw and spicy mayo", "690", false, "1606755962773-d324e0a13086");
        food(burgers, b, "Garden Veggie Burger", "Grilled vegetable patty, avocado, tomato and greens", "650", true, "1520072959219-c595dc870360");
        food(burgers, sides, "Loaded Fries", "Fries with cheese sauce and herbs", "450", true, "1573080496219-bb080dd4f877");
        food(burgers, shakes, "Oreo Shake", "Vanilla ice cream blended with Oreo cookies", "480", true, "1572490122747-3968b75cc699");

        Restaurant pizza = restaurant(owner, "Napoli Slice", "Italian",
                "Hand-stretched pizza and pasta made to order.", "F-7 Markaz, Jinnah Super", "Islamabad",
                "1513104890138-7c749659a591", 35, "200", "1000");
        Category pizzas = category(pizza, "Pizza");
        Category pasta = category(pizza, "Pasta");
        food(pizza, pizzas, "Margherita", "Tomato sauce, mozzarella and fresh basil", "1290", true, "1574071318508-1cdbab80d002");
        food(pizza, pizzas, "Chicken Pepperoni", "Chicken pepperoni and mozzarella", "1590", false, "1628840042765-356cda07504e");
        food(pizza, pizzas, "Chicken Fajita Pizza", "Fajita chicken, onions and peppers", "1490", false, "1565299624946-b28f40a0ae38");
        food(pizza, pasta, "Penne Arrabbiata", "Penne in a spicy tomato and garlic sauce", "990", true, "1621996346565-e3dbc646d9a9");

        Restaurant wok = restaurant(owner, "Golden Wok", "Chinese",
                "Wok-fried noodles, rice and dumplings.", "Bahadurabad Chowrangi", "Karachi",
                "1563245372-f21724e3856d", 30, "120", "600");
        Category mains = category(wok, "Mains");
        Category starters = category(wok, "Rice & Starters");
        food(wok, mains, "Chicken Chow Mein", "Stir-fried noodles with chicken and vegetables", "850", false, "1585032226651-759b368d7246");
        food(wok, mains, "Orange Chicken", "Crispy chicken in a tangy orange glaze with broccoli", "1150", false, "1525755662778-989d0524087e");
        food(wok, starters, "Egg Fried Rice", "Wok-fried rice with egg and spring onion", "650", false, "1603133872878-684f208fb84b");
        food(wok, starters, "Vegetable Spring Rolls (4)", "Crispy rolls with cabbage, carrot and peppers, sweet chilli dip", "550", true, "1695712641569-05eee7b37b6d");

        Restaurant biryani = restaurant(owner, "Gulshan Biryani Kitchen", "Pakistani",
                "Karachi-style chicken biryani, daal and cold drinks.", "Block 13-D, Gulshan-e-Iqbal", "Karachi",
                "1642821373181-696a54913e93", 30, "0", "500");
        Category rice = category(biryani, "Biryani");
        Category sidesPk = category(biryani, "Sides & Drinks");
        food(biryani, rice, "Chicken Biryani", "Spicy Karachi-style biryani with raita", "450", false, "1631515243349-e0cb75fb8d3a");
        food(biryani, sidesPk, "Daal Mash", "Butter tadka white lentils", "400", true, "1626500155537-93690c24099e");
        food(biryani, sidesPk, "Mint Margarita", "Fresh mint and lime, chilled", "250", true, "1556881286-fc6915169721");

        Restaurant chai = restaurant(owner, "Chai Adda", "Cafe",
                "Doodh patti, samosas and home-style curry till late.", "Main Boulevard, Johar Town", "Lahore",
                "1555396273-367ea4eb4db5", 20, "0", "300");
        Category tea = category(chai, "Tea");
        Category snacks = category(chai, "Food");
        food(chai, tea, "Doodh Patti", "Strong milk tea, served with biscuits", "180", true, "1544787219-7f47ccb76574");
        food(chai, tea, "Sulemani Chai", "Black tea with lemon and spices", "150", true, "1571934811356-5cc061b6821f");
        food(chai, snacks, "Aloo Samosa (2)", "Crispy samosas with spiced potato, green chutney", "200", true, "1601050690597-df0568f70950");
        food(chai, snacks, "Chicken Qorma with Naan", "Slow-cooked qorma with a fresh naan", "650", false, "1565557623262-b51c2513a641");

        log.info("Demo data created: 6 restaurants, logins owner@demo.fooddash and customer@demo.fooddash");
    }

    private User user(String name, String email, Role role) {
        return userRepository.findByEmail(email).orElseGet(() -> {
            User u = new User();
            u.setFullName(name);
            u.setEmail(email);
            u.setPassword(passwordEncoder.encode(DEMO_PASSWORD));
            u.setRole(role);
            return userRepository.save(u);
        });
    }

    /** Free-to-use photos hosted by Unsplash (https://unsplash.com/license). */
    private static String photo(String unsplashId, int width) {
        return unsplashId == null ? null
                : "https://images.unsplash.com/photo-" + unsplashId + "?w=" + width + "&q=70&auto=format&fit=crop";
    }

    private Restaurant restaurant(User owner, String name, String cuisine, String description, String street, String city,
                                  String photoId, int deliveryMinutes, String deliveryFee, String minimumOrder) {
        Restaurant r = new Restaurant();
        r.setOwner(owner);
        r.setName(name);
        r.setCuisineType(cuisine);
        r.setDescription(description);
        r.setAddress(new Address(street, city, null));
        r.setImageUrl(photo(photoId, 1200));
        r.setDeliveryMinutes(deliveryMinutes);
        r.setDeliveryFee(new BigDecimal(deliveryFee));
        r.setMinimumOrder(new BigDecimal(minimumOrder));
        return restaurantRepository.save(r);
    }

    private Category category(Restaurant r, String name) {
        Category c = new Category();
        c.setRestaurant(r);
        c.setName(name);
        return categoryRepository.save(c);
    }

    private void food(Restaurant r, Category c, String name, String description, String price, boolean vegetarian,
                      String photoId) {
        Food f = new Food();
        f.setRestaurant(r);
        f.setCategory(c);
        f.setName(name);
        f.setDescription(description);
        f.setPrice(new BigDecimal(price));
        f.setVegetarian(vegetarian);
        f.setImageUrl(photo(photoId, 400));
        foodRepository.save(f);
    }
}

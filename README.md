# Food Delivery App

Full-stack food delivery app with three roles: customer, restaurant owner and admin.

- **Backend:** Java 21, Spring Boot 4.2, Spring Security 7, JWT, JPA/Hibernate 7, Jackson 3, MySQL, Stripe (test mode), WebSocket (STOMP)
- **Frontend:** React 19, Vite, Tailwind CSS 4, React Router, axios, STOMP.js
- **Quality:** 90 backend tests (88% coverage with JaCoCo), 91 frontend tests (Vitest), GitHub Actions CI, Docker Compose

![Home page](docs/screenshots/home.png)

## Features

**Customer**
- Browse and search restaurants (sort by top rated or fastest delivery), pick a cuisine from a swipeable category row, view menus grouped by category
- See each restaurant's delivery time, delivery fee and minimum order before ordering
- Cart (one restaurant per cart) with subtotal, delivery fee and a small order fee below the minimum; checkout with cash on delivery or card (Stripe Checkout)
- Order tracking page with a live stepper that shows when each step happened (Placed, Accepted, Preparing, Out for delivery, Delivered); estimated arrival time; order history split into in-progress and past orders; cancel while the order is still new (paid orders are refunded), then see the refund status and a quick way to order again
- Order history shows the photo of the main dish in each order, taken at checkout
- Rate a delivered order once (1 to 5 stars and an optional comment); restaurant ratings come only from these reviews
- Save favourite restaurants with a heart and find them on the Favourites page
- Light and dark theme (follows the system setting until you pick one)

**Restaurant owner**
- Manage restaurants, categories and dishes (sold-out flag, soft delete)
- Set delivery time, delivery fee and minimum order per restaurant
- Receive new orders instantly and move them through PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED

**Admin**
- See all users and all orders

## Screenshots

| Menu | Checkout |
|---|---|
| ![Menu](docs/screenshots/menu.png) | ![Checkout](docs/screenshots/checkout.png) |
| **Owner: live new order** | **Customer: live status** |
| ![Owner live order](docs/screenshots/owner-live-order.png) | ![Customer live status](docs/screenshots/customer-live-status.png) |
| **My orders** | **Owner: menu management** |
| ![My orders](docs/screenshots/my-orders.png) | ![Owner menu](docs/screenshots/owner-menu.png) |
| **Admin panel** | **Dark theme** |
| ![Admin](docs/screenshots/admin.png) | ![Home in dark theme](docs/screenshots/home-dark.png) |
| **Dark theme: order status** | **Mobile** |
| ![Order status in dark theme](docs/screenshots/order-status-dark.png) | <img src="docs/screenshots/mobile.png" alt="Mobile view" width="280"> |

## Architecture

```
Browser (React SPA)
   │  REST /api/**  (JWT in Authorization header)
   │  STOMP over WebSocket /ws  (JWT in CONNECT frame)
   ▼
nginx (Docker) or Vite dev proxy
   ▼
Spring Boot ── Spring Security + JWT filter
   ├── auth, user, restaurant, menu, cart, order, payment, notification packages
   ├── JPA/Hibernate ──► MySQL
   └── PaymentGateway ──► Stripe Checkout API (+ signed webhook)
```

The backend is organised by feature (`restaurant/`, `menu/`, `cart/`, `order/`, `payment/`, `notification/`), each with its own entity, repository, service, controllers and DTOs. Order notifications are published as Spring events and sent over WebSocket only after the transaction commits.

## Quick start with Docker

Requirements: Docker with Compose v2.

```bash
cp .env.example .env        # set JWT_SECRET (at least 32 characters) and the passwords
docker compose up --build
```

The backend refuses to start while `JWT_SECRET` or `ADMIN_PASSWORD` still contain the `change-me` placeholder, because those example values are public. MySQL (3307) and the backend (8080) are published on `127.0.0.1` only; the browser reaches the API through nginx on port 3000.

Open http://localhost:3000. Compose starts MySQL 8.4, the backend and the frontend (nginx). With `DEMO_DATA=true` (the default in `.env.example`) the database is filled with six demo restaurants in Karachi, Lahore and Islamabad (each with a vegetarian dish) and these accounts:

| Role | Email | Password |
|---|---|---|
| Customer | `customer@demo.fooddash` | `Demo@12345` |
| Restaurant owner | `owner@demo.fooddash` | `Demo@12345` |
| Admin | value of `ADMIN_EMAIL` in `.env` | value of `ADMIN_PASSWORD` |

Demo data is created only when the database has no restaurants, and it is off by default outside Docker.

## Tests and CI

```bash
cd food-delivery-backend && ./mvnw verify     # 90 tests on H2, coverage report in target/site/jacoco/index.html
cd food-delivery-frontend && npm test         # 91 tests (Vitest + Testing Library)
```

Backend tests cover authentication, the full order flow, ownership rules (403/404), order status transitions, payments with a fake gateway, Stripe webhook signatures, WebSocket security and delivery, and the demo data seeder. Stripe itself is never called in tests.

[GitHub Actions](.github/workflows/ci.yml) runs on every push and pull request:
1. **backend**: `./mvnw verify` on JDK 21, uploads the JaCoCo report
2. **frontend**: `npm ci`, lint, tests, production build
3. **docker**: builds both images and validates `docker-compose.yml`

## Status

| Phase | Scope | Status |
|---|---|---|
| 1 | Project setup, database design, JWT login, roles | Done |
| 2 | Restaurant and menu CRUD, cart, orders, order status | Done |
| 3 | React frontend | Done |
| 4 | Stripe payments (test mode) | Done |
| 5 | Live order notifications (WebSocket) | Done |
| 6 | Tests, CI, Docker, documentation | Done |
| v2 | Spring Boot 4 upgrade, new design, restaurant filters, live order tracking, ratings, delivery fee and time, minimum order, favourites | Done |

Demo photos are free-to-use images from [Unsplash](https://unsplash.com/license), loaded from Unsplash's CDN. If a photo cannot load, the app shows a coloured cover or a plate icon instead.

**Known limitations:** no real delivery-rider role or map tracking, no image upload (restaurants and dishes use image URLs), and the WebSocket broker is in-memory, so a second backend instance would need an external broker such as RabbitMQ.

## Database design

```
users ──< restaurants ──< categories ──< foods
  │            │                          │
  │            └──────────< orders >──────┤ (order_items keep name, price + photo at checkout)
  │                          │            │
  └── carts (1 per customer) └──< order_items
        └──< cart_items >── foods

users ──< reviews >── orders (one review per delivered order) ; reviews >── restaurants
users ──< favourites >── restaurants (unique per customer and restaurant)
```

- **users**: `role` is `CUSTOMER`, `RESTAURANT_OWNER` or `ADMIN`. The email is unique, and the password is stored as a BCrypt hash.
- **restaurants**: owned by a `RESTAURANT_OWNER` user. Also hold `delivery_minutes`, `delivery_fee` and `minimum_order`, plus `rating_average` and `rating_count`, which are recalculated from the reviews table whenever a review is added (so lists can sort by rating cheaply).
- **categories**: menu sections, unique per restaurant.
- **foods**: menu items with price (`DECIMAL(10,2)`), `available` and `vegetarian` flags.
- **carts / cart_items**: one cart per customer. All items in a cart come from one restaurant.
- **payments**: one row per Stripe Checkout attempt (session id, payment intent id, amount, status). An order can have several attempts if earlier ones expired.
- **orders / order_items**: `status` goes PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED (or CANCELLED). Every change is stored in `order_status_changes` with its time, and the API returns it as `timeline`. The delivery address, food name, unit price, dish photo, delivery fee, small order fee and delivery estimate are copied when the order is placed, so later changes do not alter past orders. `total_amount` = food subtotal + delivery fee + small order fee.
- **reviews**: rating 1 to 5 and an optional comment (max 500). `order_id` is unique, so each order can be rated once. Public lists show only the first name and last initial.
- **favourites**: a customer's saved restaurants.

## Running locally

Requirements: JDK 21+ and MySQL 8 running on `localhost:3306`.

```bash
cd food-delivery-backend
cp .env.properties.example .env.properties   # then fill in your values
./mvnw spring-boot:run                        # Windows: mvnw.cmd spring-boot:run
```

The `food_delivery` database is created automatically. If `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set, an admin account is created at startup. Admins cannot register through the API.

Optional settings (environment variables or `.env.properties`):

| Variable | Default | Purpose |
|---|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/food_delivery?...` | Database connection |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Frontend origins allowed to call the API (comma-separated). Set it when the frontend runs on another host or port |
| `FRONTEND_URL` | `http://localhost:5173` | Where Stripe sends the customer back after paying |
| `JWT_EXPIRATION_MS` | `86400000` (24 hours) | Login lifetime; the frontend logs out when the token expires |
| `PAYMENT_CURRENCY` | `pkr` | Stripe currency |
| `DEMO_DATA` | `false` | Fill an empty database with the demo restaurants and accounts |

Then start the frontend in a second terminal:

```bash
cd food-delivery-frontend
npm install
npm run dev                                   # http://localhost:5173
```

See [`food-delivery-frontend/README.md`](food-delivery-frontend/README.md) for the pages and folder structure.

Run the backend tests (they use in-memory H2, so MySQL is not needed):

```bash
./mvnw test
```

## Card payments (Stripe test mode)

Card payments use [Stripe Checkout](https://docs.stripe.com/payments/checkout): the customer pays on Stripe's page, so card numbers never reach this server.

1. Create a free Stripe account and switch to **test mode**. Copy the secret key (`sk_test_...`) from Developers → API keys.
2. Put it in `food-delivery-backend/.env.properties` as `STRIPE_SECRET_KEY=sk_test_...` and restart the backend.
3. At checkout choose **Card (Stripe)** and pay with the test card `4242 4242 4242 4242`, any future date and any CVC.

Without a key, the card option is hidden and cash on delivery still works.

Webhooks are optional locally: the app confirms the payment when Stripe redirects back. To test webhooks too, install the [Stripe CLI](https://docs.stripe.com/stripe-cli) and run
`stripe listen --forward-to localhost:8080/api/payments/webhook`, then put the printed `whsec_...` value in `STRIPE_WEBHOOK_SECRET`.

## Live notifications (WebSocket)

The backend pushes order changes over STOMP/WebSocket at `/ws`, so nobody has to refresh:

- The restaurant owner gets **new orders** instantly (with a toast) and sees customer cancellations.
- The customer sees **status changes** (accepted, preparing, out for delivery, delivered) and refunds as they happen.

How it is secured:
- The client sends its JWT in the STOMP `CONNECT` frame (`Authorization: Bearer ...`). Missing or invalid tokens are rejected.
- Each user can subscribe only to their own queue, `/user/queue/orders`. Subscribing to any other destination closes the connection, and clients cannot send messages.
- Notifications are sent only after the database transaction commits, so clients never hear about a change that was rolled back.

Message format:

```json
{ "type": "NEW_ORDER | ORDER_UPDATED", "message": "Order #12 is being prepared", "order": { "id": 12, "status": "PREPARING", ... } }
```

`message` is `null` for silent updates (for example, syncing the owner's other open tabs). The navbar shows **● Live** while connected; after a reconnect the open page reloads its data.

## API

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register as `CUSTOMER` or `RESTAURANT_OWNER` and get a JWT |
| POST | `/api/auth/login` | Public | Log in and get a JWT |
| GET | `/api/users/me` | Any logged-in user | Current user's profile |
| GET | `/api/admin/users` | ADMIN | List all users |
| GET | `/api/admin/orders` | ADMIN | List all orders |
| GET | `/api/restaurants?q=` | Public | List restaurants, optional search by name, cuisine or city |
| GET | `/api/restaurants/search` | Public | Restaurants page: `q`, `cuisine` (repeatable), `city`, `openNow`, `sort` (`recommended` / `rating` / `delivery_time` / `name`), `page`, `size` (max 30). Returns `{content, page, size, totalElements, totalPages}` |
| GET | `/api/restaurants/filters` | Public | Cuisines and cities with counts, open and total counts, plus `freeDelivery` and `fastestDeliveryMinutes` (open restaurants) for the page banner |
| GET | `/api/restaurants/{id}` | Public | Restaurant details |
| GET | `/api/restaurants/{id}/menu` | Public | Available dishes grouped by category |
| GET | `/api/restaurants/{id}/reviews` | Public | Reviews, newest first (`page`, `size` max 20) |
| GET / POST | `/api/owner/restaurants` | RESTAURANT_OWNER | My restaurants / create one |
| PUT | `/api/owner/restaurants/{id}` | RESTAURANT_OWNER | Update my restaurant |
| PATCH | `/api/owner/restaurants/{id}/open` | RESTAURANT_OWNER | Open or close for orders |
| GET / POST | `/api/owner/restaurants/{id}/categories` | RESTAURANT_OWNER | List / add menu categories |
| PUT / DELETE | `/api/owner/categories/{id}` | RESTAURANT_OWNER | Rename / delete a category (its dishes move to "Other") |
| GET / POST | `/api/owner/restaurants/{id}/foods` | RESTAURANT_OWNER | List / add dishes |
| PUT / DELETE | `/api/owner/foods/{id}` | RESTAURANT_OWNER | Update / delete a dish (soft delete, removed from carts) |
| PATCH | `/api/owner/foods/{id}/availability` | RESTAURANT_OWNER | Mark a dish available or sold out |
| GET | `/api/owner/restaurants/{id}/orders` | RESTAURANT_OWNER | Orders for my restaurant |
| PATCH | `/api/owner/orders/{id}/status` | RESTAURANT_OWNER | Move an order to its next status |
| GET / DELETE | `/api/cart` | CUSTOMER | View / clear my cart |
| POST | `/api/cart/items` | CUSTOMER | Add a dish (one restaurant per cart) |
| PUT / DELETE | `/api/cart/items/{itemId}` | CUSTOMER | Change quantity / remove a dish |
| POST | `/api/orders` | CUSTOMER | Checkout: turn the cart into an order |
| GET | `/api/orders`, `/api/orders/{id}` | CUSTOMER | My orders; each order includes its status `timeline`, `subtotal`, `deliveryFee`, `review` and `reviewable` |
| POST | `/api/orders/{id}/review` | CUSTOMER | Rate a delivered order: `{rating: 1-5, comment}` |
| GET | `/api/favourites`, `/api/favourites/ids` | CUSTOMER | My saved restaurants / just their ids |
| PUT / DELETE | `/api/favourites/{restaurantId}` | CUSTOMER | Save / remove a favourite (both idempotent, 204) |
| PATCH | `/api/orders/{id}/cancel` | CUSTOMER | Cancel while PENDING_PAYMENT or PLACED (paid card orders are refunded) |
| GET | `/api/payments/config` | Public | Whether card payment is available |
| POST | `/api/orders/{id}/payment` | CUSTOMER | Start (or retry) Stripe Checkout for a card order; returns the Stripe page URL |
| POST | `/api/payments/confirm` | CUSTOMER | Called after Stripe redirects back; checks the session with Stripe |
| POST | `/api/payments/webhook` | Stripe (signed) | `checkout.session.completed` / `expired` events |

Owners can only change their own restaurants, menus and orders (403 otherwise). Customers get 404 for orders that are not theirs.

**Business rules**
- A cart holds dishes from one restaurant only. Adding from another restaurant returns 409 until the cart is cleared.
- Closed restaurants and unavailable or deleted dishes cannot be added or ordered.
- Below the restaurant's minimum order (food subtotal; the delivery fee does not count) the order is still accepted: the shortfall is charged as a small order fee, so the restaurant receives the minimum and the customer is not forced to buy food they do not want. The cart shows the fee and how much more food removes it; Stripe gets it as its own line.
- Only the customer who placed an order can rate it, only after it is DELIVERED, and only once (409 the second time).
- Card orders start as PENDING_PAYMENT and are hidden from the restaurant until Stripe confirms payment. Then they become PLACED.
- Payment is confirmed from Stripe's own data (the session is fetched from Stripe and the amount is checked), never from what the browser says.
- Cancelling or rejecting a paid card order refunds it through Stripe. Cash orders are marked paid when delivered.
- Allowed status changes: PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED. CANCELLED is allowed from PENDING_PAYMENT, PLACED or ACCEPTED (customers can cancel only before the restaurant accepts). Any other change returns 400.

Send the token as `Authorization: Bearer <token>`. Ready-made requests for every endpoint are in [`food-delivery-backend/api-test.http`](food-delivery-backend/api-test.http) (IntelliJ HTTP Client).

Example:

```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Ali Khan","email":"ali@example.com","password":"Password@123","phone":"03001234567","role":"CUSTOMER"}'
```

Errors use a single JSON format: `timestamp`, `status`, `error`, `message`, `path`, plus `fieldErrors` when validation fails.

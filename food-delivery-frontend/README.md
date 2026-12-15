# FoodDash frontend

React 19 + Vite + Tailwind CSS 4 + React Router 7 + axios + STOMP.js (live updates).

## Run

The backend must be running on `http://localhost:8080` (see the root README).

```bash
npm install
npm run dev      # http://localhost:5173
```

In development, Vite proxies `/api` and the `/ws` WebSocket to `localhost:8080`, so no CORS setup is needed.
To use a backend on another port: `VITE_PROXY_TARGET=http://localhost:8081 npm run dev`.
For a deployed backend, set `VITE_API_BASE_URL` and `VITE_WS_URL` (see `.env.example`).

## Checks

```bash
npm test          # Vitest + Testing Library (npm run test:watch while developing)
npm run lint      # oxlint
npm run build     # production build in dist/
```

In Docker, the built app is served by nginx, which also proxies `/api` and `/ws` to the backend (see `nginx.conf`).

## Pages

| Path | Who | What |
|---|---|---|
| `/` | Everyone | Restaurant list with search |
| `/restaurants/:id` | Everyone | Menu; customers can add dishes to the cart |
| `/login`, `/register` | Guests | Sign up as customer or restaurant owner |
| `/cart` | Customer | Change quantities, enter address, place order |
| `/orders` | Customer | Order history with status progress and cancel |
| `/owner` | Restaurant owner | My restaurants, add restaurant, open/close |
| `/owner/restaurants/:id` | Restaurant owner | Edit details, categories and dishes |
| `/owner/restaurants/:id/orders` | Restaurant owner | Active and completed orders, status buttons |
| `/admin` | Admin | Totals, all orders, all users |

## Structure

```
src/
  api/          axios client (JWT header, 401 → logout) and one function per endpoint
  context/      AuthContext, CartContext, ToastContext, LiveContext (WebSocket)
  components/   Navbar, ProtectedRoute, forms, badges, shared UI
  pages/        one file per route (owner/ and admin/ subfolders)
  utils/        price/date formatting, API error parsing, order status rules
```

Order pages update live over WebSocket (`useLiveOrders` in `LiveContext.jsx`). No polling.

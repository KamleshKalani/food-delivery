import client from './client'

const data = (promise) => promise.then((res) => res.data)

function toSearchParams(params) {
  const sp = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    const values = Array.isArray(value) ? value : [value]
    values.filter((v) => v !== undefined && v !== null && v !== '' && v !== false).forEach((v) => sp.append(key, String(v)))
  })
  return sp
}

export const authApi = {
  login: (body) => data(client.post('/auth/login', body)),
  register: (body) => data(client.post('/auth/register', body)),
  me: () => data(client.get('/users/me')),
}

export const restaurantApi = {
  list: (q) => data(client.get('/restaurants', { params: q ? { q } : {} })),
  // URLSearchParams repeats keys (cuisine=a&cuisine=b), which is what Spring expects for lists.
  search: (params) => data(client.get('/restaurants/search', { params: toSearchParams(params) })),
  filters: () => data(client.get('/restaurants/filters')),
  get: (id) => data(client.get(`/restaurants/${id}`)),
  menu: (id) => data(client.get(`/restaurants/${id}/menu`)),
  reviews: (id, page = 0, size = 5) => data(client.get(`/restaurants/${id}/reviews`, { params: { page, size } })),
}

export const ownerApi = {
  myRestaurants: () => data(client.get('/owner/restaurants')),
  createRestaurant: (body) => data(client.post('/owner/restaurants', body)),
  updateRestaurant: (id, body) => data(client.put(`/owner/restaurants/${id}`, body)),
  setOpen: (id, open) => data(client.patch(`/owner/restaurants/${id}/open`, { open })),

  categories: (restaurantId) => data(client.get(`/owner/restaurants/${restaurantId}/categories`)),
  createCategory: (restaurantId, name) => data(client.post(`/owner/restaurants/${restaurantId}/categories`, { name })),
  updateCategory: (id, name) => data(client.put(`/owner/categories/${id}`, { name })),
  deleteCategory: (id) => data(client.delete(`/owner/categories/${id}`)),

  foods: (restaurantId) => data(client.get(`/owner/restaurants/${restaurantId}/foods`)),
  createFood: (restaurantId, body) => data(client.post(`/owner/restaurants/${restaurantId}/foods`, body)),
  updateFood: (id, body) => data(client.put(`/owner/foods/${id}`, body)),
  setAvailability: (id, available) => data(client.patch(`/owner/foods/${id}/availability`, { available })),
  deleteFood: (id) => data(client.delete(`/owner/foods/${id}`)),

  orders: (restaurantId) => data(client.get(`/owner/restaurants/${restaurantId}/orders`)),
  updateOrderStatus: (orderId, status) => data(client.patch(`/owner/orders/${orderId}/status`, { status })),
}

export const cartApi = {
  get: () => data(client.get('/cart')),
  add: (foodId, quantity = 1) => data(client.post('/cart/items', { foodId, quantity })),
  update: (itemId, quantity) => data(client.put(`/cart/items/${itemId}`, { quantity })),
  remove: (itemId) => data(client.delete(`/cart/items/${itemId}`)),
  clear: () => data(client.delete('/cart')),
}

export const orderApi = {
  place: (deliveryAddress, paymentMethod = 'CASH_ON_DELIVERY') =>
    data(client.post('/orders', { deliveryAddress, paymentMethod })),
  mine: () => data(client.get('/orders')),
  get: (id) => data(client.get(`/orders/${id}`)),
  cancel: (id) => data(client.patch(`/orders/${id}/cancel`)),
  review: (id, rating, comment) => data(client.post(`/orders/${id}/review`, { rating, comment: comment || null })),
}

export const favouriteApi = {
  list: () => data(client.get('/favourites')),
  ids: () => data(client.get('/favourites/ids')),
  add: (restaurantId) => data(client.put(`/favourites/${restaurantId}`)),
  remove: (restaurantId) => data(client.delete(`/favourites/${restaurantId}`)),
}

export const paymentApi = {
  config: () => data(client.get('/payments/config')),
  /** Returns { url } of the Stripe-hosted checkout page. */
  startCheckout: (orderId) => data(client.post(`/orders/${orderId}/payment`)),
  confirm: (sessionId) => data(client.post('/payments/confirm', { sessionId })),
}

export const adminApi = {
  users: () => data(client.get('/admin/users')),
  orders: () => data(client.get('/admin/orders')),
}

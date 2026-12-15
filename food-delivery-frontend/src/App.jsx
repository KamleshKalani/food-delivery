import { useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import { SESSION_EXPIRED_EVENT } from './context/AuthContext'
import { useToast } from './context/ToastContext'
import AdminPanel from './pages/admin/AdminPanel'
import Cart from './pages/Cart'
import Home from './pages/Home'
import Login from './pages/Login'
import MyOrders from './pages/MyOrders'
import Favourites from './pages/Favourites'
import OrderTracking from './pages/OrderTracking'
import NotFound from './pages/NotFound'
import ManageRestaurant from './pages/owner/ManageRestaurant'
import OwnerDashboard from './pages/owner/OwnerDashboard'
import OwnerOrders from './pages/owner/OwnerOrders'
import Register from './pages/Register'
import RestaurantPage from './pages/RestaurantPage'
import Restaurants from './pages/Restaurants'

export default function App() {
  const toast = useToast()
  useEffect(() => {
    const onExpired = () => toast.info('Your session has expired. Please log in again.')
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired)
  }, [toast])

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/restaurants" element={<Restaurants />} />
          <Route path="/restaurants/:id" element={<RestaurantPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<ProtectedRoute roles={['CUSTOMER']} />}>
            <Route path="/cart" element={<Cart />} />
            <Route path="/orders" element={<MyOrders />} />
            <Route path="/orders/:id" element={<OrderTracking />} />
            <Route path="/favourites" element={<Favourites />} />
          </Route>

          <Route element={<ProtectedRoute roles={['RESTAURANT_OWNER']} />}>
            <Route path="/owner" element={<OwnerDashboard />} />
            <Route path="/owner/restaurants/:id" element={<ManageRestaurant />} />
            <Route path="/owner/restaurants/:id/orders" element={<OwnerOrders />} />
          </Route>

          <Route element={<ProtectedRoute roles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminPanel />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="border-t border-stone-100 bg-surface">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-6 text-sm text-stone-500 sm:flex-row">
          <span className="flex items-center gap-2 font-bold text-stone-800">
            <img src="/favicon.svg" alt="" className="h-6 w-6" /> FoodDash
          </span>
          <span>Powered by Kamlesh</span>
        </div>
      </footer>
    </div>
  )
}

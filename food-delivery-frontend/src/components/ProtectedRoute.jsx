import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { homePathFor, useAuth } from '../context/AuthContext'

/** Renders child routes only for logged-in users with one of the given roles. */
export default function ProtectedRoute({ roles }) {
  const { user } = useAuth()
  const location = useLocation()

  // Keep the query and hash too, e.g. ?payment=success&session_id=… after Stripe, or #rate
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search + location.hash }} />
  if (roles && !roles.includes(user.role)) return <Navigate to={homePathFor(user.role)} replace />
  return <Outlet />
}

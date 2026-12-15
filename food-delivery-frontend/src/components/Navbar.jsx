import { LogOut, Menu, ShoppingBag, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useLive } from '../context/LiveContext'
import ThemeToggle from './ThemeToggle'

const ROLE_LABEL = { CUSTOMER: 'Customer', RESTAURANT_OWNER: 'Restaurant owner', ADMIN: 'Admin' }

// Desktop: orange text with a short bar under the active link. Mobile: a filled row.
const desktopLink = ({ isActive }) =>
  `relative py-2 text-sm font-semibold transition ${isActive ? 'text-orange-600' : 'text-stone-600 hover:text-stone-900'}
   after:absolute after:inset-x-0 after:-bottom-0.5 after:mx-auto after:h-0.5 after:rounded-full after:bg-orange-500 after:transition-all
   ${isActive ? 'after:w-5' : 'after:w-0'}`
const mobileLink = ({ isActive }) =>
  `rounded-xl px-3 py-2.5 text-sm font-semibold ${isActive ? 'bg-orange-50 text-orange-700' : 'text-stone-700 hover:bg-stone-100'}`

function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const { cart } = useCart()
  const { connected } = useLive()
  const showLive = user?.role === 'CUSTOMER' || user?.role === 'RESTAURANT_OWNER'
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  const handleLogout = () => {
    logout()
    close()
    navigate('/')
  }

  const links = (className) => (
    <>
      <NavLink to="/" end className={className} onClick={close}>Home</NavLink>
      <NavLink to="/restaurants" className={className} onClick={close}>Restaurants</NavLink>
      {user?.role === 'CUSTOMER' && <NavLink to="/orders" className={className} onClick={close}>My orders</NavLink>}
      {user?.role === 'CUSTOMER' && <NavLink to="/favourites" className={className} onClick={close}>Favourites</NavLink>}
      {user?.role === 'RESTAURANT_OWNER' && <NavLink to="/owner" className={className} onClick={close}>My restaurants</NavLink>}
      {user?.role === 'ADMIN' && <NavLink to="/admin" className={className} onClick={close}>Admin</NavLink>}
    </>
  )

  return (
    <header className="sticky top-0 z-40 border-b border-stone-100 bg-surface/85 backdrop-blur-md">
      <div className="container-page flex h-16 items-center gap-6 sm:h-18">
        <Link to="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-stone-900" onClick={close}>
          <img src="/favicon.svg" alt="" className="h-9 w-9" />
          <span>Food<span className="text-orange-500">Dash</span></span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Main">{links(desktopLink)}</nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {showLive && (
            <span className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold sm:flex ${
              connected ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}
              title={connected ? 'Live updates are on' : 'Reconnecting… order updates may be delayed'}>
              <span className={`h-2 w-2 rounded-full ${connected ? 'animate-pulse bg-emerald-500' : 'bg-stone-300'}`} />
              {connected ? 'Live' : 'Offline'}
            </span>
          )}

          <ThemeToggle />

          {user?.role === 'CUSTOMER' && (
            <Link to="/cart" className="btn-icon" aria-label={`Cart, ${cart.totalQuantity} items`} onClick={close}>
              <ShoppingBag className="h-5 w-5" />
              {cart.totalQuantity > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full brand-solid px-1 text-[11px] font-bold ring-2 ring-surface">
                  {cart.totalQuantity}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <div className="hidden items-center gap-2 md:flex">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-100 text-sm font-bold text-orange-700"
                title={`${user.fullName} · ${ROLE_LABEL[user.role]}`} aria-hidden="true">
                {initials(user.fullName)}
              </span>
              <span className="hidden flex-col leading-tight lg:flex">
                <span className="text-sm font-bold text-stone-900">{user.fullName.split(' ')[0]}</span>
                <span className="text-xs text-stone-500">{ROLE_LABEL[user.role]}</span>
              </span>
              <button type="button" onClick={handleLogout} className="btn-ghost px-3" aria-label="Log out" title="Log out">
                <LogOut className="h-4 w-4" /> <span className="sr-only lg:not-sr-only">Log out</span>
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link to="/login" className="btn-ghost">Log in</Link>
              <Link to="/register" className="btn-dark">Sign up</Link>
            </div>
          )}

          <button type="button" className="btn-icon md:hidden" onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-stone-100 bg-surface md:hidden">
          <nav className="container-page flex flex-col gap-1 py-3" aria-label="Mobile">
            {links(mobileLink)}
            {user ? (
              <button type="button" onClick={handleLogout} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-stone-700 hover:bg-stone-100">
                <LogOut className="h-4 w-4" /> Log out ({user.fullName.split(' ')[0]})
              </button>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link to="/login" className="btn-secondary" onClick={close}>Log in</Link>
                <Link to="/register" className="btn-dark" onClick={close}>Sign up</Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}

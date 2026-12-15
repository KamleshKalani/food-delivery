import { ArrowRight, Bike, Clock, Radio, Store } from 'lucide-react'
import { useEffect, useRef } from 'react'

/**
 * Banner on the restaurants page. Every number comes from GET /api/restaurants/filters,
 * so nothing here is a promise the app cannot keep.
 */
export default function RestaurantsBanner({ filters, showFastestCta, onFastest }) {
  const cityCount = filters?.cities.length ?? 0
  return (
    <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-orange-100 via-orange-50 to-amber-50 ring-1 ring-orange-100"
      aria-labelledby="restaurants-banner-title">
      {/* Soft shapes so the left side is not flat */}
      <div className="pointer-events-none absolute -top-16 -left-16 size-56 rounded-full bg-surface/40 blur-2xl" aria-hidden="true" />

      <div className="relative grid items-center gap-6 px-6 py-8 sm:px-10 sm:py-10 md:grid-cols-[1fr_minmax(0,380px)]">
        <div className="max-w-lg">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-bold text-orange-600 shadow-sm">
            <Radio className="size-3.5" aria-hidden="true" /> Every order tracked live
          </p>
          <h2 id="restaurants-banner-title" className="mt-3 text-2xl font-extrabold tracking-tight text-balance text-stone-900 sm:text-3xl lg:text-4xl">
            Fresh food, tracked <span className="text-orange-600">to your door</span>
          </h2>
          <p className="mt-2 text-stone-600">
            {filters && filters.total > 0
              ? `${filters.total} restaurants in ${cityCount} ${cityCount === 1 ? 'city' : 'cities'}. Pick one, then watch your order move from kitchen to door.`
              : 'Browse local restaurants and order in a few taps.'}
          </p>

          {filters && filters.total > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2 text-sm font-semibold text-stone-700" aria-label="At a glance">
              <Fact icon={Store}>{filters.openNow} open now</Fact>
              {filters.fastestDeliveryMinutes != null && <Fact icon={Clock}>From {filters.fastestDeliveryMinutes} min</Fact>}
              {filters.freeDelivery > 0 && <Fact icon={Bike}>{filters.freeDelivery} with free delivery</Fact>}
            </ul>
          )}

          {showFastestCta && filters?.openNow > 0 && (
            <button type="button" onClick={onFastest} className="btn-primary mt-6">
              See fastest delivery <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <DeliveryScene />
      </div>
    </section>
  )
}

function Fact({ icon: Icon, children }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-full bg-surface/80 px-3 py-1.5 shadow-sm ring-1 ring-orange-100 backdrop-blur">
      <Icon className="size-4 text-orange-500" aria-hidden="true" /> {children}
    </li>
  )
}

const ROUTE = 'M78 150 C 150 152, 160 86, 236 92 S 318 146, 344 122'

const RIDE_MS = 6000

/** Kitchen-to-door illustration: a scooter rides the dashed route from the restaurant to the pin. Decorative. */
function DeliveryScene() {
  const routeRef = useRef(null)
  const scooterRef = useRef(null)

  // Moves the scooter along the route with requestAnimationFrame. It writes the transform straight to the
  // element, so React does not re-render 60 times a second. With reduced motion it stays parked mid-route.
  useEffect(() => {
    const route = routeRef.current
    const scooter = scooterRef.current
    if (!route || !scooter || typeof route.getTotalLength !== 'function') return undefined // e.g. jsdom in tests
    const length = route.getTotalLength()
    const place = (fraction) => {
      const point = route.getPointAtLength(length * fraction)
      scooter.setAttribute('transform', `translate(${point.x} ${point.y})`)
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      place(0.55)
      return undefined
    }
    let frame
    const start = performance.now()
    const tick = (now) => {
      place(((now - start) % RIDE_MS) / RIDE_MS)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div className="relative hidden md:block" aria-hidden="true">
      <svg viewBox="0 0 400 200" className="h-auto w-full" role="presentation">
        {/* Sun-like blob behind the city */}
        <circle cx="300" cy="96" r="84" fill="#fed7aa" opacity="0.55" />

        {/* Skyline */}
        <g fill="#fdba74" opacity="0.45">
          <rect x="120" y="70" width="34" height="96" rx="4" />
          <rect x="160" y="46" width="26" height="120" rx="4" />
          <rect x="192" y="84" width="40" height="82" rx="4" />
          <rect x="262" y="58" width="30" height="108" rx="4" />
          <rect x="298" y="78" width="38" height="88" rx="4" />
        </g>
        <g fill="#ffffff" opacity="0.6">
          {[[128, 82], [140, 82], [128, 98], [140, 98], [167, 60], [177, 60], [167, 76], [177, 76], [270, 72], [282, 72], [270, 88], [282, 88]]
            .map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="6" height="8" rx="1.5" />)}
        </g>

        {/* Ground */}
        <rect x="16" y="164" width="368" height="10" rx="5" fill="#fed7aa" />

        {/* Restaurant */}
        <g transform="translate(40 118)">
          <rect x="0" y="14" width="56" height="34" rx="5" fill="#ffffff" />
          <path d="M-4 16 h64 l-6 -14 h-52 z" fill="#f97316" />
          <path d="M8 2 v14 M20 2 v14 M32 2 v14 M44 2 v14" stroke="#ffffff" strokeWidth="4" opacity="0.5" />
          <rect x="21" y="28" width="14" height="20" rx="2" fill="#fdba74" />
        </g>

        {/* Home */}
        <g transform="translate(326 112)">
          <path d="M0 22 L22 4 L44 22 Z" fill="#ea580c" />
          <rect x="5" y="20" width="34" height="32" rx="3" fill="#ffffff" />
          <rect x="17" y="34" width="10" height="18" rx="2" fill="#fdba74" />
        </g>

        {/* Route */}
        <path ref={routeRef} d={ROUTE} fill="none" stroke="#f97316" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="2 9" />

        {/* Pin over the home */}
        <g className="motion-safe:animate-float">
          <path d="M348 54 c-11 0 -19 8 -19 18 c0 13 19 30 19 30 s19 -17 19 -30 c0 -10 -8 -18 -19 -18 z" fill="#ea580c" />
          <circle cx="348" cy="72" r="7" fill="#ffffff" />
        </g>

        {/* Scooter riding the route */}
        <g ref={scooterRef} transform="translate(78 150)">
          <circle r="21" fill="#ffffff" opacity="0.95" />
          <circle r="16" fill="#f97316" />
          <Bike x="-9" y="-9" width="18" height="18" color="#ffffff" strokeWidth={2.4} />
        </g>
      </svg>

      {/* Small honest status card: tracking is a real feature */}
      <div className="absolute top-2 left-4 inline-flex items-center gap-2 rounded-2xl bg-surface px-3 py-2 text-xs font-bold text-stone-800 shadow-soft">
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />
          <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
        </span>
        Live tracking on every order
      </div>
    </div>
  )
}

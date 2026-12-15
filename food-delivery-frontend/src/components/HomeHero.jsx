import {
  ArrowRight, Banknote, Bike, ChefHat, CheckCircle2, ClipboardCheck, House, Radio, Search, ShieldCheck,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import useReducedMotion from '../hooks/useReducedMotion'
import { unsplash } from '../utils/cuisines'

const HERO_IMAGE = unsplash('1546069901-ba9599a7e63c', 900)
const STATIC_PLACEHOLDER = 'Search for food, restaurants or city…'

const FEATURES = [
  { icon: Radio, title: 'Live tracking', text: 'Real-time status' },
  { icon: ShieldCheck, title: 'Secure payments', text: 'Powered by Stripe' },
  { icon: Banknote, title: 'Cash on delivery', text: 'Pay at your door' },
]

// The same four stages the tracking page shows, so the illustration matches the real product.
const DEMO_STAGES = [
  { icon: ClipboardCheck, label: 'Order placed' },
  { icon: ChefHat, label: 'Preparing' },
  { icon: Bike, label: 'On the way' },
  { icon: House, label: 'Delivered' },
]
const STAGE_MS = 2600
const PARKED_STAGE = 2

// Each block of the left column rises in a little after the one above it.
const rise = (step) => ({ className: 'motion-safe:animate-rise', style: { animationDelay: `${step * 90}ms` } })

/** Types each word, holds it, deletes it, then moves to the next. Returns null when switched off. */
function useTypewriter(words, enabled) {
  const [state, setState] = useState({ index: 0, length: 0, deleting: false })
  const active = enabled && words.length > 0
  const word = active ? words[state.index % words.length] : ''

  useEffect(() => {
    if (!active) return undefined
    const full = state.length === word.length
    const delay = state.deleting ? 40 : full ? 1500 : 85
    const timer = setTimeout(() => setState((s) => {
      if (!s.deleting && s.length < word.length) return { ...s, length: s.length + 1 }
      if (!s.deleting) return { ...s, deleting: true }
      if (s.length > 0) return { ...s, length: s.length - 1 }
      return { index: s.index + 1, length: 0, deleting: false }
    }), delay)
    return () => clearTimeout(timer)
  }, [active, word, state])

  return active ? word.slice(0, state.length) : null
}

export default function HomeHero({ query, setQuery, onSubmit, cuisines = [] }) {
  const reducedMotion = useReducedMotion()
  const [imageFailed, setImageFailed] = useState(false)
  // Only real cuisine names from the API are typed, and only while the box is empty.
  const typed = useTypewriter(cuisines, !reducedMotion && query === '')
  const placeholder = typed === null ? STATIC_PLACEHOLDER : `Search for ${typed}`

  return (
    <section className="relative overflow-hidden">
      <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-orange-200/40 blur-3xl" aria-hidden="true" />
      <div className="container-page relative grid items-center gap-12 py-12 sm:py-16 lg:grid-cols-[1.05fr_1fr] lg:py-20">
        <div>
          <p {...rise(0)}>
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-100">
              <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
              Fresh · Local · Tracked live
            </span>
          </p>
          <h1 {...rise(1)}>
            <span className="mt-5 block text-4xl leading-[1.08] font-extrabold tracking-tight text-stone-900 sm:text-6xl">
              Delicious food,
              <br />
              delivered{' '}
              <span className="relative inline-block text-orange-500">
                fast
                <svg className="absolute -bottom-2 left-0 w-full text-orange-400" viewBox="0 0 120 12" fill="none" aria-hidden="true" preserveAspectRatio="none">
                  <path d="M3 9C30 3 80 2 117 7" pathLength="1" strokeDasharray="1" stroke="currentColor" strokeWidth="5" strokeLinecap="round"
                    className="motion-safe:animate-draw" />
                </svg>
              </span>
            </span>
          </h1>
          <p {...rise(2)}>
            <span className="mt-5 block max-w-md text-lg text-stone-600">
              Your favourite local restaurants, at your doorstep. Order in a few taps and watch it come to you.
            </span>
          </p>

          <div {...rise(3)}>
            <form onSubmit={onSubmit} role="search" className="mt-8 flex max-w-lg items-center gap-2 rounded-full border border-stone-100 bg-surface p-1.5 pl-5 shadow-lift transition-shadow focus-within:ring-4 focus-within:ring-orange-100">
              <Search className="h-5 w-5 flex-none text-stone-400" aria-hidden="true" />
              <label htmlFor="search" className="sr-only">Search restaurants</label>
              <input id="search" type="search" value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none" />
              <button type="submit" className="group flex h-11 w-11 flex-none items-center justify-center rounded-full brand-solid brand-solid-hover shadow-brand transition active:scale-95" aria-label="Search">
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
              </button>
            </form>
          </div>

          <ul className="mt-8 grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-3">
            {FEATURES.map((f, i) => (
              <li key={f.title} {...rise(4 + i)}>
                <span className="group flex items-center gap-3">
                  <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-orange-50 text-orange-500 transition group-hover:-translate-y-0.5 group-hover:bg-orange-100">
                    <f.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-sm font-bold whitespace-nowrap text-stone-900">{f.title}</span>
                    <span className="text-xs text-stone-500">{f.text}</span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        {!imageFailed && <HeroVisual reducedMotion={reducedMotion} onImageError={() => setImageFailed(true)} />}
      </div>
    </section>
  )
}

function HeroVisual({ reducedMotion, onImageError }) {
  return (
    <div className="relative mx-auto hidden w-full max-w-md motion-safe:animate-rise lg:block" style={{ animationDelay: '200ms' }} aria-hidden="true">
      <div className="absolute inset-0 translate-x-6 translate-y-4 rounded-[58%_42%_55%_45%/48%_56%_44%_52%] bg-linear-to-br from-orange-400 to-orange-500 motion-safe:animate-morph" />
      <div className="absolute -top-4 -left-6 h-20 w-20 rounded-full bg-amber-300/70 blur-xl motion-safe:animate-glow" />
      {/* A dashed orbit gives the plate depth; it turns with the photo so the scene feels alive but calm. */}
      <div className="absolute -inset-5 rounded-full border-2 border-dashed border-orange-200 motion-safe:animate-turn" />
      <div className="relative aspect-square overflow-hidden rounded-full bg-orange-50 shadow-2xl ring-8 ring-surface">
        <img src={HERO_IMAGE} alt="" onError={onImageError} className="h-full w-full scale-125 object-cover motion-safe:animate-turn" />
      </div>

      <div className="absolute -bottom-2 -left-10 motion-safe:animate-drift">
        <LiveOrderCard reducedMotion={reducedMotion} />
      </div>
      <div className="absolute top-8 -right-4 motion-safe:animate-drift" style={{ animationDelay: '-2.5s' }}>
        <div className="flex items-center gap-2 rounded-full bg-surface px-3 py-2 text-xs font-bold text-stone-800 shadow-lift">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Paid with Stripe
        </div>
      </div>
    </div>
  )
}

/** Illustrates live tracking by stepping through the real order stages. Parked on "On the way" with reduced motion. */
export function LiveOrderCard({ reducedMotion }) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (reducedMotion) return undefined
    const timer = setInterval(() => setTick((t) => t + 1), STAGE_MS)
    return () => clearInterval(timer)
  }, [reducedMotion])

  const index = reducedMotion ? PARKED_STAGE : tick % DEMO_STAGES.length
  const stage = DEMO_STAGES[index]
  const done = index === DEMO_STAGES.length - 1

  return (
    <div className="w-64 rounded-2xl bg-surface px-4 py-3 shadow-lift" data-testid="live-order-card">
      <div className="flex items-center gap-3">
        <span key={stage.label} className={`flex h-10 w-10 flex-none items-center justify-center rounded-full text-white transition-colors motion-safe:animate-swap ${done ? 'bg-emerald-500' : 'bg-orange-500'}`}>
          <stage.icon className="h-5 w-5" />
        </span>
        <span className="min-w-0 leading-tight">
          <span key={stage.label} className="block truncate text-sm font-bold text-stone-900 motion-safe:animate-swap">
            Your order: {stage.label}
          </span>
          <span className="text-xs text-stone-500">Updated live, no refresh</span>
        </span>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {DEMO_STAGES.map((s, i) => (
          <span key={s.label} className="h-1.5 overflow-hidden rounded-full bg-stone-100">
            <span className={`block h-full rounded-full transition-all duration-700 ease-out ${done ? 'bg-emerald-500' : 'bg-orange-500'} ${i <= index ? 'w-full' : 'w-0'}`} />
          </span>
        ))}
      </div>
    </div>
  )
}

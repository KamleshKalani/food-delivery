import { ArrowRight, Banknote, Bike, CreditCard, Search, ShoppingBag } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ORDER_STEPS, STATUS_LABELS } from '../utils/orderStatus'

const SEARCH_FIELDS = ['Name', 'Cuisine', 'City']
const SHOWN_STATUS = 'OUT_FOR_DELIVERY'

/** Reveals once the section scrolls into view. Without IntersectionObserver (old browsers, jsdom) it shows at once. */
function useInView() {
  const ref = useRef(null)
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    if (inView || !ref.current) return undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true)
        observer.disconnect()
      }
    }, { threshold: 0.25 })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [inView])
  return [ref, inView]
}

export default function HowItWorks({ cuisines = [] }) {
  const [ref, inView] = useInView()
  // Real cuisine names when the API has them, otherwise the three things the search box matches.
  const chips = cuisines.length >= 3 ? cuisines.slice(0, 3) : SEARCH_FIELDS

  const steps = [
    {
      icon: Search, title: 'Pick a restaurant', text: 'Search by name, cuisine or city and browse the menu.',
      preview: <SearchPreview chips={chips} />,
    },
    {
      icon: ShoppingBag, title: 'Order in seconds', text: 'Pay with card through Stripe or choose cash on delivery.',
      preview: <PaymentPreview />,
    },
    {
      icon: Bike, title: 'Track it live', text: 'See every status change the moment the restaurant updates it.',
      preview: <TrackingPreview />,
    },
  ]

  return (
    <section className="container-page pb-14" aria-labelledby="how-title">
      <div ref={ref} className="card relative overflow-hidden px-6 py-10 sm:px-10">
        <div className="absolute -right-24 -bottom-24 h-64 w-64 rounded-full bg-orange-100/60 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">How it works</p>
            <h2 id="how-title" className="section-title mt-1 text-balance">From craving to doorstep in three steps</h2>
          </div>
          <Link to="/restaurants" className="btn-primary hidden flex-none sm:inline-flex">
            Start an order <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <ol className="relative mt-8 grid gap-5 md:grid-cols-3 md:gap-8">
          {steps.map((s, i) => (
            <li key={s.title}
              className={`group relative flex flex-col rounded-2xl border border-stone-100 bg-cream p-5 transition duration-300 hover:-translate-y-1 hover:border-orange-100 hover:shadow-lift ${inView ? 'motion-safe:animate-rise' : 'motion-safe:opacity-0'}`}
              style={{ animationDelay: `${i * 140}ms` }}>
              <div className="flex items-center gap-3">
                <span className="relative flex h-12 w-12 flex-none items-center justify-center rounded-2xl bg-orange-500 text-white shadow-brand transition group-hover:scale-105">
                  <s.icon className="h-6 w-6" aria-hidden="true" />
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-stone-900 text-[11px] font-extrabold text-stone-50 ring-2 ring-cream">
                    {i + 1}
                  </span>
                </span>
                <h3 className="font-bold text-stone-900">
                  <span className="sr-only">Step {i + 1}: </span>{s.title}
                </h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-stone-500">{s.text}</p>
              <div className="mt-auto pt-5" aria-hidden="true">{s.preview}</div>

              {i < steps.length - 1 && (
                <span className="absolute top-1/2 -right-[1.4rem] z-10 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-stone-100 bg-surface text-orange-500 shadow-soft md:flex" aria-hidden="true">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              )}
            </li>
          ))}
        </ol>
        {/* On phones the call to action follows the steps, so it comes after the reader has seen them. */}
        <Link to="/restaurants" className="btn-primary relative mt-6 w-full sm:hidden">
          Start an order <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}

function PreviewFrame({ children }) {
  return <div className="rounded-xl border border-stone-100 bg-surface p-3 shadow-soft">{children}</div>
}

function SearchPreview({ chips }) {
  return (
    <PreviewFrame>
      <div className="flex items-center gap-2 rounded-full bg-stone-50 px-3 py-1.5 text-xs text-stone-400">
        <Search className="h-3.5 w-3.5" /> Search restaurants
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {chips.map((c, i) => (
          <span key={c} className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${i === 0 ? 'bg-orange-500 text-white' : 'bg-orange-50 text-orange-700'}`}>
            {c}
          </span>
        ))}
      </div>
    </PreviewFrame>
  )
}

function PaymentPreview() {
  const options = [
    { icon: CreditCard, label: 'Card', note: 'Stripe', selected: true },
    { icon: Banknote, label: 'Cash on delivery', note: 'At your door', selected: false },
  ]
  return (
    <PreviewFrame>
      <div className="space-y-1.5">
        {options.map((o) => (
          <div key={o.label} className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs ${o.selected ? 'bg-orange-50 ring-1 ring-orange-200' : 'bg-stone-50'}`}>
            <span className={`flex h-3.5 w-3.5 flex-none items-center justify-center rounded-full border-2 ${o.selected ? 'border-orange-500' : 'border-stone-300'}`}>
              {o.selected && <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />}
            </span>
            <o.icon className="h-3.5 w-3.5 text-stone-500" />
            <span className="font-semibold whitespace-nowrap text-stone-800">{o.label}</span>
            <span className="ml-auto text-[11px] whitespace-nowrap text-stone-400 md:max-lg:hidden">{o.note}</span>
          </div>
        ))}
      </div>
    </PreviewFrame>
  )
}

function TrackingPreview() {
  const current = ORDER_STEPS.indexOf(SHOWN_STATUS)
  return (
    <PreviewFrame>
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-stone-800">{STATUS_LABELS[SHOWN_STATUS]}</span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />
            <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </span>
          Live
        </span>
      </div>
      <div className="mt-3 flex items-center">
        {ORDER_STEPS.map((step, i) => (
          <span key={step} className="flex flex-1 items-center last:flex-none">
            <span className={`h-2.5 w-2.5 flex-none rounded-full ${i < current ? 'bg-orange-500' : i === current ? 'bg-orange-500 ring-4 ring-orange-100' : 'bg-stone-200'}`} />
            {i < ORDER_STEPS.length - 1 && <span className={`h-0.5 flex-1 ${i < current ? 'bg-orange-500' : 'bg-stone-200'}`} />}
          </span>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-stone-400">
        <span>{STATUS_LABELS[ORDER_STEPS[0]]}</span>
        <span>{STATUS_LABELS[ORDER_STEPS[ORDER_STEPS.length - 1]]}</span>
      </div>
    </PreviewFrame>
  )
}

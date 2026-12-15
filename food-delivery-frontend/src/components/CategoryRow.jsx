import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import useReducedMotion from '../hooks/useReducedMotion'

/**
 * One row of category cards that scrolls sideways (swipe on phones, arrows on wider screens).
 * The arrows only work when there is more in that direction, and a soft fade at the edge shows the row continues.
 */
export default function CategoryRow({ title, titleId, action, children }) {
  const ref = useRef(null)
  const reducedMotion = useReducedMotion()
  const [edges, setEdges] = useState({ prev: false, next: false })

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const update = () => setEdges({
      prev: el.scrollLeft > 4,
      next: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    })
    el.addEventListener('scroll', update, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update)
    observer?.observe(el)
    return () => {
      el.removeEventListener('scroll', update)
      observer?.disconnect()
    }
  }, [])

  const scrollBy = (direction) => {
    const el = ref.current
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: reducedMotion ? 'auto' : 'smooth' })
  }

  return (
    <>
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 id={titleId} className="section-title">{title}</h2>
        <div className="flex items-center gap-3">
          <div className="hidden gap-2 sm:flex">
            <button type="button" className="btn-icon h-9 w-9" onClick={() => scrollBy(-1)} disabled={!edges.prev} aria-label="Previous categories">
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" className="btn-icon h-9 w-9" onClick={() => scrollBy(1)} disabled={!edges.next} aria-label="Next categories">
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {action}
        </div>
      </div>

      <div className="relative">
        <div ref={ref} role="list" aria-labelledby={titleId}
          className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 -mb-4 pt-2 pb-7 [scrollbar-width:none] sm:-mx-1 sm:scroll-px-1 sm:px-1 [&::-webkit-scrollbar]:hidden">
          {children}
        </div>

        <span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 left-0 hidden w-12 bg-linear-to-r from-cream to-transparent transition-opacity sm:block ${edges.prev ? 'opacity-100' : 'opacity-0'}`} />
        <span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 right-0 hidden w-12 bg-linear-to-l from-cream to-transparent transition-opacity sm:block ${edges.next ? 'opacity-100' : 'opacity-0'}`} />
      </div>
    </>
  )
}

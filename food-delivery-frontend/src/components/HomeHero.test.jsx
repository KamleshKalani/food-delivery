import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import HomeHero, { LiveOrderCard } from './HomeHero'

function mockReducedMotion(reduce) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: reduce, addEventListener: vi.fn(), removeEventListener: vi.fn() })
}

// Each typed letter schedules the next timer after a render, so advance one step per act().
function typeSteps(count, ms = 85) {
  for (let i = 0; i < count; i++) act(() => { vi.advanceTimersByTime(ms) })
}

function Hero({ query = '', cuisines = ['Biryani'] }) {
  return <HomeHero query={query} setQuery={() => {}} onSubmit={(e) => e.preventDefault()} cuisines={cuisines} />
}

describe('HomeHero', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    delete window.matchMedia
  })

  it('types real cuisine names into the search placeholder', () => {
    mockReducedMotion(false)
    render(<Hero />)
    const input = screen.getByLabelText('Search restaurants')
    typeSteps(3)
    expect(input).toHaveAttribute('placeholder', 'Search for Bir')
    typeSteps(4)
    expect(input).toHaveAttribute('placeholder', 'Search for Biryani')
  })

  it('keeps the static placeholder with reduced motion or no cuisines', () => {
    mockReducedMotion(true)
    const { unmount } = render(<Hero />)
    act(() => { vi.advanceTimersByTime(2000) })
    expect(screen.getByLabelText('Search restaurants')).toHaveAttribute('placeholder', 'Search for food, restaurants or city…')
    unmount()

    mockReducedMotion(false)
    render(<Hero cuisines={[]} />)
    expect(screen.getByLabelText('Search restaurants')).toHaveAttribute('placeholder', 'Search for food, restaurants or city…')
  })

  it('still submits the search form', () => {
    const onSubmit = vi.fn((e) => e.preventDefault())
    render(<HomeHero query="pizza" setQuery={() => {}} onSubmit={onSubmit} cuisines={[]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })
})

describe('LiveOrderCard', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('steps through the real order stages and loops', () => {
    render(<LiveOrderCard reducedMotion={false} />)
    const card = screen.getByTestId('live-order-card')
    expect(card).toHaveTextContent('Your order: Order placed')
    act(() => { vi.advanceTimersByTime(2600) })
    expect(card).toHaveTextContent('Your order: Preparing')
    act(() => { vi.advanceTimersByTime(2600 * 2) })
    expect(card).toHaveTextContent('Your order: Delivered')
    act(() => { vi.advanceTimersByTime(2600) })
    expect(card).toHaveTextContent('Your order: Order placed')
  })

  it('stays on "On the way" with reduced motion', () => {
    render(<LiveOrderCard reducedMotion />)
    act(() => { vi.advanceTimersByTime(10000) })
    expect(screen.getByTestId('live-order-card')).toHaveTextContent('Your order: On the way')
  })
})

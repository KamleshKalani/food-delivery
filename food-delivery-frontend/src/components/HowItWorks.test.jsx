import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import HowItWorks from './HowItWorks'

const renderSection = (cuisines) => render(<MemoryRouter><HowItWorks cuisines={cuisines} /></MemoryRouter>)

describe('HowItWorks', () => {
  it('lists the three steps in order with a link to start an order', () => {
    renderSection([])
    const steps = within(screen.getByRole('list')).getAllByRole('heading', { level: 3 })
    expect(steps.map((h) => h.textContent)).toEqual([
      'Step 1: Pick a restaurant', 'Step 2: Order in seconds', 'Step 3: Track it live',
    ])
    // One link for phones (after the steps) and one for wider screens (in the header); CSS shows only one.
    const links = screen.getAllByRole('link', { name: /start an order/i })
    expect(links).toHaveLength(2)
    links.forEach((link) => expect(link).toHaveAttribute('href', '/restaurants'))
  })

  it('previews real cuisines when there are enough, otherwise the search fields', () => {
    const { unmount } = renderSection(['BBQ', 'Cafe', 'Chinese', 'Italian'])
    expect(screen.getByText('BBQ')).toBeInTheDocument()
    expect(screen.queryByText('Italian')).not.toBeInTheDocument()
    unmount()

    renderSection(['BBQ'])
    expect(screen.getByText('Cuisine')).toBeInTheDocument()
    expect(screen.queryByText('BBQ')).not.toBeInTheDocument()
  })

  it('shows the real order stages in the tracking preview', () => {
    renderSection([])
    expect(screen.getByText('Out for delivery')).toBeInTheDocument()
    expect(screen.getByText('Placed')).toBeInTheDocument()
    expect(screen.getByText('Delivered')).toBeInTheDocument()
  })
})

import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import FoodImage from './FoodImage'
import RestaurantCard from './RestaurantCard'

describe('FoodImage', () => {
  it('shows the photo, then a placeholder if it fails to load', () => {
    const { container } = render(<FoodImage src="https://example.com/dish.jpg" />)
    const img = container.querySelector('img')
    expect(img).toHaveAttribute('src', 'https://example.com/dish.jpg')

    fireEvent.error(img)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText('🍽️')).toBeInTheDocument()
  })

  it('shows a placeholder when there is no photo', () => {
    render(<FoodImage src={null} />)
    expect(screen.getByText('🍽️')).toBeInTheDocument()
  })
})

describe('RestaurantCard', () => {
  const base = { id: 1, name: 'Karachi Grill', cuisineType: 'BBQ', address: { city: 'Karachi' }, imageUrl: null }

  it('shows an Open badge and falls back to the first letter without a photo', () => {
    render(<MemoryRouter><RestaurantCard restaurant={{ ...base, open: true }} /></MemoryRouter>)
    expect(screen.getByText('Open')).toBeInTheDocument()
    expect(screen.getByText('K')).toBeInTheDocument()
    expect(screen.getByText('BBQ')).toBeInTheDocument()
    expect(screen.getByText('Karachi')).toBeInTheDocument()
  })

  it('shows a Closed badge for closed restaurants', () => {
    render(<MemoryRouter><RestaurantCard restaurant={{ ...base, open: false }} /></MemoryRouter>)
    expect(screen.getByText('Closed')).toBeInTheDocument()
  })
})

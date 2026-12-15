import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { restaurantApi } from '../api/services'
import ReviewList from './ReviewList'

vi.mock('../api/services', () => ({ restaurantApi: { reviews: vi.fn() } }))

const review = (id, rating, comment = null) => ({ id, rating, comment, customerName: 'Ali K.', createdAt: '2026-12-13T14:00:00Z' })

describe('ReviewList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('says there are no reviews without calling the API', () => {
    render(<ReviewList restaurant={{ id: 1, ratingCount: 0, averageRating: null }} />)
    expect(screen.getByText(/No reviews yet/)).toBeInTheDocument()
    expect(restaurantApi.reviews).not.toHaveBeenCalled()
  })

  it('shows reviews newest first and loads more on request', async () => {
    vi.mocked(restaurantApi.reviews)
      .mockResolvedValueOnce({ content: [review(2, 5, 'Loved it')], totalElements: 2 })
      .mockResolvedValueOnce({ content: [review(1, 3)], totalElements: 2 })
    const user = userEvent.setup()
    render(<ReviewList restaurant={{ id: 1, ratingCount: 2, averageRating: 4 }} />)

    expect(await screen.findByText('Loved it')).toBeInTheDocument()
    expect(screen.getByText('4.0')).toBeInTheDocument()
    expect(restaurantApi.reviews).toHaveBeenCalledWith(1, 0, 5)

    await user.click(screen.getByRole('button', { name: 'Show more reviews' }))
    expect(await screen.findByRole('img', { name: '3 out of 5 stars' })).toBeInTheDocument()
    expect(restaurantApi.reviews).toHaveBeenLastCalledWith(1, 1, 5)
    expect(screen.queryByRole('button', { name: 'Show more reviews' })).not.toBeInTheDocument()
  })
})

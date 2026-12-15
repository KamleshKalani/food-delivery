import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import FoodForm from './FoodForm'

const categories = [{ id: 3, name: 'BBQ' }]

describe('FoodForm', () => {
  it('sends a clean request body', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(<FoodForm categories={categories} submitLabel="Add dish" onSubmit={onSubmit} />)

    await userEvent.type(screen.getByLabelText(/Dish name/), 'Chicken Tikka')
    await userEvent.type(screen.getByLabelText(/Price/), '850')
    await userEvent.selectOptions(screen.getByLabelText('Category'), '3')
    await userEvent.click(screen.getByLabelText('Vegetarian'))
    await userEvent.click(screen.getByRole('button', { name: 'Add dish' }))

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Chicken Tikka',
      description: null,
      price: 850,
      imageUrl: null,
      vegetarian: true,
      categoryId: 3,
    })
  })

  it('shows field errors returned by the backend', async () => {
    const error = { response: { data: { message: 'Validation failed', fieldErrors: { price: 'must be greater than or equal to 0.01' } } } }
    render(<FoodForm categories={[]} submitLabel="Add dish" onSubmit={vi.fn().mockRejectedValue(error)} />)

    await userEvent.type(screen.getByLabelText(/Dish name/), 'Free food')
    await userEvent.click(screen.getByRole('button', { name: 'Add dish' }))

    expect(await screen.findByText('must be greater than or equal to 0.01')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Validation failed')
  })
})

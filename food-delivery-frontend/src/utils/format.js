const priceFormatter = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 2 })
const dateFormatter = new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium', timeStyle: 'short' })

export const formatPrice = (value) => `Rs ${priceFormatter.format(Number(value ?? 0))}`

export const formatDate = (iso) => (iso ? dateFormatter.format(new Date(iso)) : '')

const timeFormatter = new Intl.DateTimeFormat('en-PK', { hour: 'numeric', minute: '2-digit' })

/** "7:42 pm" */
export const formatTime = (iso) => (iso ? timeFormatter.format(new Date(iso)) : '')

/** "Free delivery" or "Rs 150 delivery" */
export const deliveryFeeLabel = (fee) => (Number(fee ?? 0) > 0 ? `${formatPrice(fee)} delivery` : 'Free delivery')

/** "4.5" (always one decimal) or null when there are no reviews yet */
export const formatRating = (value) => (value == null ? null : Number(value).toFixed(1))

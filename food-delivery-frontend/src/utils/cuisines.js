// Free-to-use photos from Unsplash (https://unsplash.com/license).
export const unsplash = (id, width = 400) =>
  `https://images.unsplash.com/photo-${id}?w=${width}&h=${width}&q=70&auto=format&fit=crop`

// Cuisine is free text typed by owners, so photos are matched by keyword. First match wins.
const CUISINE_PHOTOS = [
  [['burger', 'fast food'], '1568901346375-23c9450c58cd'],
  [['pizza', 'italian'], '1565299624946-b28f40a0ae38'],
  [['bbq', 'grill', 'barbecue', 'kebab'], '1599487488170-d11ec9c172f0'],
  [['biryani', 'pakistani', 'desi'], '1563379091339-03b21ab4a4f8'],
  [['indian', 'curry'], '1588166524941-3bf61a9c41db'],
  [['cafe', 'café', 'tea', 'chai', 'coffee'], '1544787219-7f47ccb76574'],
  [['chinese', 'asian', 'noodle', 'thai'], '1585032226651-759b368d7246'],
  [['sushi', 'japanese'], '1579584425555-c3ce17fd4351'],
  [['mexican', 'taco'], '1613514785940-daed07799d9b'],
  [['dessert', 'cake', 'sweet', 'bakery'], '1578985545062-69928b1d9587'],
  [['healthy', 'salad', 'vegan', 'vegetarian'], '1512621776951-a57141f2eefd'],
  [['drink', 'juice', 'shake', 'beverage'], '1497534446932-c925b458314e'],
  [['steak', 'continental', 'western'], '1600891964092-4316c288032e'],
]
const DEFAULT_PHOTO = '1504674900247-0877df9cc836'

export function cuisinePhoto(cuisine, width) {
  const text = (cuisine || '').toLowerCase()
  const match = CUISINE_PHOTOS.find(([keywords]) => keywords.some((k) => text.includes(k)))
  return unsplash(match ? match[1] : DEFAULT_PHOTO, width)
}

/** Unique cuisines from a restaurant list, most common first, then A–Z. */
export function cuisinesOf(restaurants) {
  const counts = new Map()
  for (const r of restaurants) {
    const c = r.cuisineType?.trim()
    if (c) counts.set(c, (counts.get(c) || 0) + 1)
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c]) => c)
}

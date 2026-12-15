import { useState } from 'react'

/** Dish thumbnail, or a neutral plate icon when there is no photo or it fails to load. */
export default function FoodImage({ src, className = 'h-24 w-24' }) {
  const [failedUrl, setFailedUrl] = useState(null)

  if (src && failedUrl !== src) {
    return (
      <img src={src} alt="" loading="lazy" onError={() => setFailedUrl(src)}
        className={`${className} flex-none rounded-xl bg-stone-200 object-cover`} />
    )
  }
  return (
    <div aria-hidden="true"
      className={`${className} flex flex-none items-center justify-center rounded-xl bg-orange-50 text-3xl`}>
      🍽️
    </div>
  )
}

export default function EmptyState({ icon = '🍽️', title, children }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-14 text-center">
      <div className="text-4xl">{icon}</div>
      <h3 className="text-lg font-semibold text-stone-900">{title}</h3>
      {children && <div className="text-sm text-stone-500">{children}</div>}
    </div>
  )
}

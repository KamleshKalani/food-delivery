import { Link } from 'react-router-dom'
import EmptyState from '../components/EmptyState'

export default function NotFound() {
  return (
    <div className="container-page py-14">
      <EmptyState icon="🧭" title="Page not found">
        <Link to="/" className="btn-primary mt-3">Back to restaurants</Link>
      </EmptyState>
    </div>
  )
}

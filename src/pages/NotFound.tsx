import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState } from '../components/ui/Card'
import { Button } from '../components/ui/Button'

export default function NotFound() {
  return (
    <div className="px-6 py-16">
      <EmptyState
        icon={<Compass size={28} />}
        title="Page not found"
        action={
          <Link to="/">
            <Button variant="primary">Go to the dashboard</Button>
          </Link>
        }
      >
        This address does not match any lesson, exercise or page. Use the search (Ctrl+K) to find what you need.
      </EmptyState>
    </div>
  )
}

import { BarChart3, BookOpen, Database, LayoutDashboard, ListChecks, Route, Settings, SquareTerminal, Timer, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/path', label: 'Learning Path', icon: Route },
  { to: '/lessons', label: 'SQL Lessons', icon: BookOpen },
  { to: '/practice', label: 'Practice Challenges', icon: ListChecks },
  { to: '/playground', label: 'SQL Playground', icon: SquareTerminal },
  { to: '/explorer', label: 'Database Explorer', icon: Database },
  { to: '/mock-exam', label: 'Mock Exam', icon: Timer },
  { to: '/progress', label: 'My Progress', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

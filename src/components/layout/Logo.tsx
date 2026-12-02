import { Link } from 'react-router-dom'

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="8" fill="var(--ql-accent-soft)" stroke="var(--ql-accent-line)" />
      <ellipse cx="16" cy="10" rx="8" ry="3" fill="none" stroke="var(--ql-accent)" strokeWidth="2" />
      <path d="M8 10v11c0 1.7 3.6 3 8 3" fill="none" stroke="var(--ql-accent)" strokeWidth="2" strokeLinecap="round" />
      <path d="M24 10v5" fill="none" stroke="var(--ql-accent)" strokeWidth="2" strokeLinecap="round" />
      <path d="M8 15.5c0 1.7 3.6 3 8 3" fill="none" stroke="var(--ql-accent)" strokeWidth="2" strokeLinecap="round" opacity=".6" />
      <path d="m19.5 19.5 3 3 5-5.5" fill="none" stroke="var(--ql-fg)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-md" aria-label="QueryLab home">
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-tight text-fg">
        Query<span className="text-accent">Lab</span>
      </span>
    </Link>
  )
}

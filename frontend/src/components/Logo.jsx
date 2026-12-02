import { Link } from 'react-router-dom'

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="brand" aria-label="RingMatch, inicio">
      <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="#13294B" />
        <path d="M14 18h36M14 32h36M14 46h36" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".35" />
        <circle cx="32" cy="32" r="13" fill="#C8102E" />
        <path d="M26 33.5l4 4 8-9" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>RING<span className="accent">MATCH</span></span>
    </Link>
  )
}

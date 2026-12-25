import { appHref } from '../lib/urls'

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <a className={`brand${compact ? ' brand-compact' : ''}`} href={appHref('/')} aria-label="Gapura Bola home">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 50 50" fill="none">
          <defs><radialGradient id="orb" cx=".35" cy=".3"><stop stopColor="#fff0a1"/><stop offset=".42" stopColor="#e6b842"/><stop offset="1" stopColor="#92541e"/></radialGradient></defs>
          <circle cx="25" cy="25" r="22" stroke="#a93420" strokeWidth="2" />
          <circle cx="25" cy="25" r="20" stroke="#f4cf64" strokeWidth="1.5" />
          <circle cx="25" cy="25" r="14" fill="url(#orb)" stroke="#ffe595" strokeWidth="1" />
          <path d="M12 22q13 7 26 0M12 28q13-7 26 0M25 11q-7 14 0 28m0-28q7 14 0 28" stroke="#a67529" strokeWidth="1.1" fill="none" opacity=".85" />
          <path d="m17 10 2 3-2 3-2-3 2-3Zm17 23 2 3-2 3-2-3 2-3Z" fill="#fff1a4" />
        </svg>
      </span>
      <span className="brand-words">
        <span className="brand-name">gapura <b>bola</b></span>
        <span className="brand-tag">THE GRAND LINE OF IMAGES</span>
      </span>
    </a>
  )
}

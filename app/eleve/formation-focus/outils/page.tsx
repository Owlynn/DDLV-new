'use client'

import Link from 'next/link'
import { OUTILS_FOCUS } from '@/lib/outils-focus'
import { card } from '@/components/eleve/ui'

export default function OutilsFocusPage() {
  return (
    <div style={{ maxWidth: 960 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginBottom: '0.3rem' }}>Outils</h2>
        <p style={{ color: 'rgba(255,255,255,0.6)' }}>Des outils pour s'entraîner entre les séances.</p>
      </div>
      <ul style={{ listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '1rem' }}>
        {OUTILS_FOCUS.map(o => (
          <li key={o.href}>
            <Link href={o.href} style={{ ...card, height: '100%', color: '#fff', textDecoration: 'none', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 26, color: '#cf3594' }}>{o.icon}</span>
              <span style={{ fontSize: '1.05rem', fontWeight: 600 }}>{o.label}</span>
              <span style={{ fontSize: '0.85rem', lineHeight: 1.5, color: 'rgba(255,255,255,0.6)' }}>{o.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

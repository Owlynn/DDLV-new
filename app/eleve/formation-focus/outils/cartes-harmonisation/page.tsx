'use client'

import Link from 'next/link'
import CartesHarmonisation from '@/components/eleve/CartesHarmonisation'

export default function CartesHarmonisationPage() {
  return (
    <div style={{ maxWidth: 1400 }}>
      <Link href="/eleve/formation-focus/outils" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.75rem', fontSize: '0.85rem', color: 'rgba(255,255,255,0.65)', textDecoration: 'none' }}>
        <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 17 }}>arrow_back</span>
        Outils
      </Link>
      <div style={{ marginBottom: '1.25rem' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginBottom: '0.3rem' }}>Cartes d'harmonisation</h2>
        <p style={{ color: 'rgba(255,255,255,0.6)', maxWidth: 760, lineHeight: 1.5 }}>
          Des boucles de 3 ou 4 accords à chanter à trois voix, dans six modes, avec des mouvements conjoints seulement. Écoute les trois voix, ou coupe-en une pour la chanter toi-même.
        </p>
      </div>
      <CartesHarmonisation />
    </div>
  )
}

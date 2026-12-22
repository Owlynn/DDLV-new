'use client'

import { useState } from 'react'
import Link from 'next/link'
import { OUTILS_FOCUS, type OutilSlug } from '@/lib/outils-focus'
import { card } from '@/components/eleve/ui'
import CartesHarmonisation from '@/components/eleve/CartesHarmonisation'
import GestesFocus from '@/components/eleve/GestesFocus'
import IntervallesMorceaux from '@/components/eleve/IntervallesMorceaux'
import RessourcesFocus from '@/components/eleve/RessourcesFocus'
import ScriptsImpro from '@/components/eleve/ScriptsImpro'
import GammesPiano from '@/components/eleve/GammesPiano'

// Section « Outils », partagée : pages séparées dans l'espace élève, tout dans le même onglet dans /admin.

const BASE = '/eleve/formation-focus/outils'
const COMPOSANTS: Record<OutilSlug, React.ComponentType<{ admin?: boolean }>> = {
  scripts: ScriptsImpro,
  gestes: GestesFocus,
  intervalles: IntervallesMorceaux,
  gammes: GammesPiano,
  ressources: RessourcesFocus,
  'cartes-harmonisation': CartesHarmonisation,
}

/** Liste des outils. Avec `onOpen`, chaque outil s'ouvre sur place ; sinon c'est un lien vers sa page. */
export function OutilsListe({ onOpen }: { onOpen?: (slug: OutilSlug) => void }) {
  const style: React.CSSProperties = { ...card, width: '100%', height: '100%', color: '#fff', textDecoration: 'none', textAlign: 'left', fontFamily: 'inherit', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '0.7rem' }
  return (
    <div style={{ maxWidth: 960 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginBottom: '0.3rem' }}>Outils</h2>
        <p style={{ color: 'rgba(255,255,255,0.6)' }}>Des outils pour s'entraîner entre les séances.</p>
      </div>
      <ul style={{ listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '1rem' }}>
        {OUTILS_FOCUS.filter(o => onOpen || !o.adminSeulement).map(o => {
          const contenu = (
            <>
              <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 26, color: '#cf3594' }}>{o.icon}</span>
              <span style={{ fontSize: '1.05rem', fontWeight: 600 }}>{o.label}</span>
              {o.adminSeulement && <span style={{ alignSelf: 'flex-start', padding: '0.15rem 0.6rem', borderRadius: 999, fontSize: '0.72rem', color: '#f0a830', border: '1px solid rgba(240,168,48,0.5)' }}>Visible seulement dans l’admin</span>}
              <span style={{ fontSize: '0.85rem', lineHeight: 1.5, color: 'rgba(255,255,255,0.6)' }}>{o.description}</span>
            </>
          )
          return (
            <li key={o.slug}>
              {onOpen
                ? <button type="button" onClick={() => onOpen(o.slug)} style={style}>{contenu}</button>
                : <Link href={`${BASE}/${o.slug}`} style={style}>{contenu}</Link>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Un outil avec son titre et le retour à la liste (`onBack` dans /admin, lien dans l'espace élève). */
export function OutilVue({ slug, onBack }: { slug: OutilSlug; onBack?: () => void }) {
  const outil = OUTILS_FOCUS.find(o => o.slug === slug)!
  const Composant = COMPOSANTS[slug]
  const style: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.75rem', padding: 0, border: 'none', background: 'none', fontFamily: 'inherit', fontSize: '0.85rem', color: 'rgba(255,255,255,0.65)', textDecoration: 'none', cursor: 'pointer' }
  const retour = (
    <>
      <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 17 }}>arrow_back</span>
      Outils
    </>
  )
  return (
    <div style={{ maxWidth: 1400 }}>
      {onBack ? <button type="button" onClick={onBack} style={style}>{retour}</button> : <Link href={BASE} style={style}>{retour}</Link>}
      <div style={{ marginBottom: '1.25rem' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginBottom: '0.3rem' }}>{outil.label}</h2>
        <p style={{ color: 'rgba(255,255,255,0.6)', maxWidth: 760, lineHeight: 1.5 }}>{outil.intro}</p>
      </div>
      <Composant admin={!!onBack} />
    </div>
  )
}

/** Onglet « Outils » de /admin : les mêmes outils que les élèves. */
export default function FocusOutils() {
  const [ouvert, setOuvert] = useState<OutilSlug | null>(null)
  return ouvert ? <OutilVue slug={ouvert} onBack={() => setOuvert(null)} /> : <OutilsListe onOpen={setOuvert} />
}

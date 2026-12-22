'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase-client'
import { card } from '@/components/eleve/ui'
import { ExerciceDetail, IconButton, Modal, btnAccent, btnGhost, input, normaliser } from '@/components/ManagerUI'
import { ExerciceForm } from '@/components/ExercicesManager'
import { dateCourte } from '@/lib/co-suivi'
import { FOCUS_TAG } from '@/lib/formation-focus'
import { FOCUS_SEANCE_COLUMNS, toFocusSeance, type FocusSeance } from '@/lib/focus-seances'
import { EXERCICE_COLUMNS, fetchNotions, notionLabels, notionsDe, type Exercice, type Notion } from '@/lib/suivi'

// Tous les exercices vus en Formation Focus, en cartes : ceux des séances publiées, des devoirs Focus,
// et ceux marqués « visible_focus ». Espace élève (lecture) et /admin → Formation Focus → Exercices (ajout, modification ;
// les exercices que les élèves ne voient pas encore y sont signalés).

interface Fiche { exo: Exercice; seances: FocusSeance[]; devoirs: string[]; visible: boolean; rang: number }
const doux = 'rgba(255,255,255,0.62)'

export default function FocusExercices({ admin = false }: { admin?: boolean }) {
  const [fiches, setFiches] = useState<Fiche[]>([])
  const [notions, setNotions] = useState<Notion[]>([])
  const [toutesSeances, setToutesSeances] = useState<FocusSeance[]>([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [recherche, setRecherche] = useState('')
  const [seance, setSeance] = useState('')
  const [notion, setNotion] = useState('')
  const [looper, setLooper] = useState<boolean | null>(null) // null : tous
  const [ouvert, setOuvert] = useState<Fiche | null>(null)
  const [edition, setEdition] = useState<Partial<Exercice> | null>(null)

  async function charger() {
    const [e, s, d, n] = await Promise.all([
      supabase.from('exercices').select(EXERCICE_COLUMNS).order('created_at'),
      supabase.from('focus_seances').select(FOCUS_SEANCE_COLUMNS).eq('publiee', true).order('ordre').order('created_at'),
      supabase.from('devoirs').select('exercice_id, date_limite').eq('contexte', FOCUS_TAG).not('exercice_id', 'is', null).order('date_limite'),
      fetchNotions(),
    ])
    const err = e.error ?? s.error ?? d.error
    setErreur(err ? `Chargement impossible : ${err.message}` : '')
    const seances = (s.data ?? []).map(toFocusSeance)
    const devoirs = (d.data ?? []) as { exercice_id: string; date_limite: string }[]
    setToutesSeances(seances)
    setNotions(n)
    setFiches(((e.data ?? []) as Exercice[]).map(exo => {
      const vues = seances.filter(x => Object.values(x.exercices).some(ids => ids?.includes(exo.id)))
      const dates = devoirs.filter(x => x.exercice_id === exo.id).map(x => x.date_limite)
      const visible = vues.length > 0 || dates.length > 0 || !!exo.visible_focus
      return { exo, seances: vues, devoirs: dates, visible, rang: vues.length ? seances.indexOf(vues[vues.length - 1]) : seances.length }
    }).filter(f => admin || f.visible).sort((a, b) => b.rang - a.rang)) // les plus récents d'abord
    setChargement(false)
  }
  useEffect(() => { charger() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const parId = useMemo(() => new Map(notions.map(n => [n.id, n])), [notions])
  const etiquettes = useMemo(() => [...new Set(fiches.flatMap(f => notionLabels(f.exo, parId)))].sort((a, b) => a.localeCompare(b, 'fr')), [fiches, parId])
  const q = normaliser(recherche)
  const visibles = fiches.filter(f => (!seance || f.seances.some(s => s.id === seance))
    && (looper === null || f.exo.looper === looper)
    && (!notion || notionLabels(f.exo, parId).includes(notion))
    && (!q || normaliser(`${f.exo.titre} ${f.exo.description ?? ''} ${notionLabels(f.exo, parId).join(' ')}`).includes(q)))
  const select: React.CSSProperties = { ...input, flex: '1 1 180px', maxWidth: 300, minWidth: 0, fontSize: '1rem' }
  const opt = { background: '#1a0b2e' }

  return (
    <div style={{ maxWidth: 1200, color: '#fff' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.3rem' }}>Exercices</h2>
          <div style={{ color: doux, fontSize: '0.9rem', maxWidth: 640 }}>{admin
            ? 'Ce que voient les élèves : les exercices des séances publiées et des devoirs, et ceux que vous rendez visibles.'
            : 'Tous les exercices vus depuis le début de la formation. Ouvre une carte pour lire l’explication.'}</div>
        </div>
        {admin && (
          <button type="button" style={btnAccent} onClick={() => setEdition({ titre: '', description: '', notions_objectifs: [], visible_focus: true })}>
            <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 19 }}>add</span>Ajouter un exercice
          </button>
        )}
      </div>

      {erreur && <div role="alert" style={{ color: '#fca5a5', fontSize: '0.88rem', marginBottom: '1rem' }}>{erreur}</div>}

      {chargement ? <div style={{ color: doux }}>Chargement…</div> : (
        <>
          <div role="group" aria-label="Filtrer selon le looper" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.8rem' }}>
            {([[null, 'Tous'], [true, 'Faisable au looper'], [false, 'Pas faisable au looper']] as [boolean | null, string][]).map(([v, l]) => (
              <button key={l} type="button" aria-pressed={looper === v} onClick={() => setLooper(v)}
                style={{ ...btnGhost, minHeight: 42, padding: '0.45rem 1rem', color: '#fff', background: looper === v ? 'rgba(207,53,148,0.2)' : 'rgba(255,255,255,0.04)', borderColor: looper === v ? 'rgba(207,53,148,0.65)' : 'rgba(255,255,255,0.15)' }}>{l}</button>
            ))}
          </div>
          <div role="search" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center', marginBottom: '1.5rem' }}>
            <input type="search" value={recherche} onChange={e => setRecherche(e.target.value)} placeholder="Rechercher un exercice…" aria-label="Rechercher un exercice" style={select} />
            <select value={seance} onChange={e => setSeance(e.target.value)} aria-label="Filtrer par séance" style={select}>
              <option value="" style={opt}>Toutes les séances</option>
              {toutesSeances.map(s => <option key={s.id} value={s.id} style={opt}>{s.date}{s.theme.trim() ? ` · ${s.theme.trim()}` : ''}</option>)}
            </select>
            <select value={notion} onChange={e => setNotion(e.target.value)} aria-label="Filtrer par objectif" style={select}>
              <option value="" style={opt}>Tous les objectifs</option>
              {etiquettes.map(l => <option key={l} value={l} style={opt}>{l}</option>)}
            </select>
            <span role="status" style={{ fontSize: '0.85rem', color: doux }}>{visibles.length} exercice{visibles.length > 1 ? 's' : ''}</span>
          </div>

          {visibles.length === 0 ? <div style={{ color: doux }}>Aucun exercice ne correspond.</div> : (
            <ul style={{ listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))', gap: '1rem' }}>
              {visibles.map(f => {
                const labels = notionLabels(f.exo, parId)
                return (
                  <li key={f.exo.id} style={{ ...card, position: 'relative', padding: '1.1rem 1.2rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    <button type="button" onClick={() => setOuvert(f)} aria-label={`Ouvrir l'exercice : ${f.exo.titre}`} style={{ position: 'absolute', inset: 0, border: 'none', background: 'transparent', cursor: 'pointer', borderRadius: 'inherit' }} />
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                      <h3 style={{ flex: 1, minWidth: 0, fontSize: '1.05rem', fontWeight: 600, lineHeight: 1.3, overflowWrap: 'anywhere' }}>{f.exo.titre}</h3>
                      {admin && <span style={{ position: 'relative' }}><IconButton icon="edit" title={`Modifier « ${f.exo.titre} »`} onClick={() => setEdition(f.exo)} /></span>}
                    </div>
                    {!f.visible && <span style={{ alignSelf: 'flex-start', padding: '0.15rem 0.6rem', borderRadius: 999, fontSize: '0.72rem', color: '#f0a830', border: '1px solid rgba(240,168,48,0.5)' }}>Pas visible par les élèves</span>}
                    <div style={{ fontSize: '0.9rem', lineHeight: 1.5, color: f.exo.description?.trim() ? 'rgba(255,255,255,0.82)' : doux, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {f.exo.description?.trim() || 'Explication à venir.'}
                    </div>
                    <Looper exo={f.exo} admin={admin} />
                    {labels.length > 0 && <div style={{ fontSize: '0.8rem', color: '#e79bd0' }}>{labels.join(' · ')}</div>}
                    <Origine fiche={f} admin={admin} style={{ marginTop: 'auto', paddingTop: '0.2rem' }} />
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      {ouvert && (
        <Modal title={ouvert.exo.titre} subtitle="Exercice" onClose={() => setOuvert(null)}>
          {ouvert.exo.description?.trim()
            ? <ExerciceDetail exercice={ouvert.exo} notions={notionsDe(ouvert.exo, parId)} />
            : <div style={{ color: doux, fontSize: '0.95rem' }}>Explication à venir.</div>}
          <div style={{ marginTop: '1.1rem' }}><Looper exo={ouvert.exo} admin={admin} /></div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginTop: '1.4rem' }}>
            <Origine fiche={ouvert} admin={admin} />
            {admin && <button type="button" style={btnGhost} onClick={() => { setEdition(ouvert.exo); setOuvert(null) }}>Modifier</button>}
          </div>
        </Modal>
      )}

      {edition && (
        <Modal title={edition.id ? "Modifier l'exercice" : 'Nouvel exercice'} onClose={() => setEdition(null)}>
          <ExerciceForm
            draft={{ id: edition.id, titre: edition.titre ?? '', description: edition.description ?? '', notions_objectifs: edition.notions_objectifs ?? [], visible_focus: edition.visible_focus ?? false, looper: edition.looper ?? null }}
            usedIn={0} notions={notions}
            onNotionCreated={n => setNotions(l => [...l, n].sort((a, b) => a.libelle.localeCompare(b.libelle)))}
            onCancel={() => setEdition(null)}
            onSaved={() => { setEdition(null); charger() }}
          />
        </Modal>
      )}
    </div>
  )
}

/** Repère « faisable au looper » ; ce qui reste à préciser n'est signalé qu'à l'admin. */
function Looper({ exo, admin }: { exo: Exercice; admin: boolean }) {
  if (exo.looper == null) return admin ? <div style={{ fontSize: '0.8rem', color: '#f0a830' }}>Looper : à préciser</div> : null
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', color: exo.looper ? '#6fd3e2' : doux }}>
      <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 16 }}>{exo.looper ? 'repeat' : 'groups'}</span>
      {exo.looper ? 'Faisable au looper' : 'Pas faisable au looper'}
    </div>
  )
}

/** « Vu le 21/10, 4/11 · Devoir du 15/01/27 » */
function Origine({ fiche, admin, style }: { fiche: Fiche; admin: boolean; style?: React.CSSProperties }) {
  if (!fiche.seances.length && !fiche.devoirs.length) return <span />
  const lien: React.CSSProperties = { color: '#fff', textDecoration: 'underline', textUnderlineOffset: 3, pointerEvents: 'auto' }
  return (
    <div style={{ position: 'relative', pointerEvents: 'none', fontSize: '0.8rem', color: doux, ...style }}>
      {fiche.seances.length > 0 && <>Vu le {fiche.seances.map((s, i) => <span key={s.id}>{i > 0 && ', '}{admin ? s.date : <Link href={`/eleve/formation-focus/seances?seance=${s.id}`} title={s.theme} style={lien}>{s.date}</Link>}</span>)}</>}
      {fiche.seances.length > 0 && fiche.devoirs.length > 0 && ' · '}
      {fiche.devoirs.length > 0 && <>Devoir du {fiche.devoirs.map(dateCourte).join(', ')}</>}
    </div>
  )
}

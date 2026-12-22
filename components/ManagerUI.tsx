'use client'

import { useEffect, useRef, useState } from 'react'
import { TYPES_NOTION, type Exercice, type Notion } from '@/lib/suivi'

// Briques partagées des écrans de gestion (suivi des séances, exercices) : modale, champs, boutons, tableau.

/* ── Modale ───────────────────────────────────────────── */

// Modales ouvertes, de la plus ancienne à la plus récente : Échap ne ferme que celle du dessus.
const openModals: symbol[] = []

export function Modal({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: React.ReactNode }) {
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const id = Symbol()
    openModals.push(id)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && openModals[openModals.length - 1] === id) onCloseRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      openModals.splice(openModals.indexOf(id), 1)
    }
  }, [])

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(5,0,12,0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={e => e.stopPropagation()}
        style={{ width: '100%', maxWidth: 640, maxHeight: '90vh', display: 'flex', flexDirection: 'column', borderRadius: '1.1rem', background: 'linear-gradient(160deg, #24103d 0%, #160829 100%)', border: '1px solid rgba(255,255,255,0.12)', boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', padding: '1.25rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '1.15rem', fontWeight: 600 }}>{title}</div>
            {subtitle && <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.45)', marginTop: '0.2rem' }}>{subtitle}</div>}
          </div>
          <IconButton icon="close" title="Fermer" onClick={onClose} />
        </div>
        <div style={{ padding: '1.25rem 1.5rem 1.5rem', overflowY: 'auto' }}>{children}</div>
      </div>
    </div>
  )
}

export const th: React.CSSProperties = {
  padding: '0.8rem 1rem',
  fontSize: '0.65rem',
  fontWeight: 500,
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  color: 'rgba(255,255,255,0.35)',
}

export const td: React.CSSProperties = {
  padding: '0.85rem 1rem',
  fontSize: '0.85rem',
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    // div plutôt que <label> : un label contenant plusieurs boutons activerait le premier au clic sur le texte
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', minWidth: 0 }}>
      <span style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'rgba(255,255,255,0.4)' }}>{label}</span>
      {children}
    </div>
  )
}

export function FilterPill({ active, onClick, color, children }: { active: boolean; onClick: () => void; color: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} style={{ fontSize: '0.75rem', padding: '0.3rem 0.8rem', borderRadius: 999, cursor: 'pointer', fontFamily: 'inherit', border: active ? `1px solid ${color}` : '1px solid rgba(255,255,255,0.15)', background: active ? `${color}26` : 'transparent', color: active ? color : 'rgba(255,255,255,0.45)' }}>
      {children}
    </button>
  )
}

export function IconButton({ icon, title, onClick, danger, disabled }: { icon: string; title: string; onClick: () => void; danger?: boolean; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} title={title} aria-label={title} disabled={disabled} style={{ display: 'inline-flex', padding: '0.3rem', border: 'none', background: 'transparent', borderRadius: '0.5rem', cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.25 : 1, color: danger ? 'rgba(248,113,113,0.7)' : 'rgba(255,255,255,0.5)' }}>
      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{icon}</span>
    </button>
  )
}

export const input: React.CSSProperties = {
  padding: '0.6rem 0.8rem',
  borderRadius: '0.6rem',
  border: '1px solid rgba(255,255,255,0.15)',
  background: 'rgba(255,255,255,0.05)',
  color: '#fff',
  fontSize: '0.875rem',
  fontFamily: 'inherit',
  outline: 'none',
  colorScheme: 'dark',
}

export const btnAccent: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
  padding: '0.6rem 1.1rem', borderRadius: '0.75rem', border: 'none',
  background: 'linear-gradient(135deg, #5b2ab5, #cf3594)', color: '#fff',
  fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
}

export const btnGhost: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
  padding: '0.6rem 1.1rem', borderRadius: '0.75rem',
  border: '1px solid rgba(255,255,255,0.15)', background: 'transparent', color: 'rgba(255,255,255,0.75)',
  fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit',
}


/* ── Exercices et notions ─────────────────────────────── */

/** Détail d'un exercice (modale) : notions, objectifs et autres étiquettes, description, puis auteur et source. */
export function ExerciceDetail({ exercice, notions }: { exercice: Exercice; notions: Notion[] }) {
  const credit = creditExercice(exercice)
  if (!notions.length && !exercice.description?.trim() && !credit) {
    return <p style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.4)', margin: 0 }}>Pas encore de détails pour cet exercice.</p>
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {TYPES_NOTION.map(t => {
        const labels = notions.filter(n => (n.type ?? null) === t.key).map(n => n.libelle)
        return labels.length > 0 && (
          <section key={t.label}>
            <SectionLabel>{t.key ? t.pluriel : 'Étiquettes'}</SectionLabel>
            <NotionChips labels={labels} tone={t.key} />
          </section>
        )
      })}
      {exercice.description?.trim() && (
        <section>
          <SectionLabel>Description de l'exercice</SectionLabel>
          <p style={{ fontSize: '0.92rem', lineHeight: 1.65, color: 'rgba(255,255,255,0.88)', whiteSpace: 'pre-wrap', margin: 0 }}>{exercice.description}</p>
        </section>
      )}
      {credit && (
        <p style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.5)', margin: 0, paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          {credit}
          {exercice.source_url && (
            <> · <a href={exercice.source_url} target="_blank" rel="noopener noreferrer" style={{ color: '#e884c2' }}>voir la fiche d'origine</a></>
          )}
        </p>
      )}
    </div>
  )
}

/** « Gaël Aubrit · Sources RIV », ou null. */
export function creditExercice(exercice: Pick<Exercice, 'auteur' | 'source'>) {
  const parts = [exercice.auteur?.trim(), exercice.source?.trim()].filter(Boolean)
  return parts.length ? parts.join(' · ') : null
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'rgba(255,255,255,0.35)', marginBottom: '0.45rem' }}>{children}</div>
}

const CHIP_TONES: Record<string, { color: string; border: string; background: string }> = {
  notion: { color: '#d9c6ff', border: 'rgba(142,91,216,0.5)', background: 'rgba(142,91,216,0.15)' },
  objectif: { color: '#f6b3d8', border: 'rgba(207,53,148,0.5)', background: 'rgba(207,53,148,0.14)' },
  autre: { color: 'rgba(255,255,255,0.75)', border: 'rgba(255,255,255,0.25)', background: 'rgba(255,255,255,0.06)' },
}

export function NotionChips({ labels, onRemove, tone, tones }: {
  labels: string[]
  onRemove?: (index: number) => void
  tone?: 'notion' | 'objectif' | null // couleur commune ; undefined = violet historique
  tones?: ('notion' | 'objectif' | null | undefined)[] // couleur par étiquette
}) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
      {labels.map((label, i) => (
        <span key={`${label}-${i}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.75rem', padding: onRemove ? '0.2rem 0.3rem 0.2rem 0.65rem' : '0.2rem 0.65rem', borderRadius: 999, ...chipTone(tones ? tones[i] : tone) }}>
          {label}
          {onRemove && (
            <button type="button" onClick={() => onRemove(i)} aria-label={`Retirer ${label}`} style={{ display: 'inline-flex', padding: 0, border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', opacity: 0.7 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 15 }}>close</span>
            </button>
          )}
        </span>
      ))}
    </div>
  )
}

function chipTone(t: 'notion' | 'objectif' | null | undefined) {
  const c = CHIP_TONES[t === undefined ? 'notion' : t ?? 'autre']
  return { color: c.color, border: `1px solid ${c.border}`, background: c.background }
}

/**
 * Choix de notions dans une liste, avec recherche. Si aucune notion ne correspond exactement,
 * propose de la créer (onCreate doit l'insérer en base et renvoyer la notion créée).
 */
export function NotionPicker({ notions, selected, onChange, onCreate }: {
  notions: Notion[]
  selected: string[]
  onChange: (ids: string[]) => void
  onCreate: (libelle: string) => Promise<Notion | null>
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  // Ferme la liste au clic en dehors
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const byId = new Map(notions.map(n => [n.id, n]))
  const q = query.trim().toLowerCase()
  const rang = (n: Notion) => (n.type === 'notion' ? 0 : n.type === 'objectif' ? 1 : 2)
  const matches = notions
    .filter(n => !selected.includes(n.id) && (!q || normaliser(n.libelle).includes(normaliser(q))))
    .sort((a, b) => rang(a) - rang(b) || a.libelle.localeCompare(b.libelle, 'fr'))
    .slice(0, 80)
  const exact = notions.some(n => n.libelle.toLowerCase() === q)

  function add(id: string) {
    onChange([...selected, id])
    setQuery('')
  }

  async function create() {
    const libelle = query.trim()
    if (!libelle) return
    setCreating(true)
    const created = await onCreate(libelle)
    setCreating(false)
    if (created) add(created.id)
  }

  return (
    <div ref={boxRef} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      {selected.length > 0 && (
        <NotionChips labels={selected.map(id => byId.get(id)?.libelle ?? '?')} tones={selected.map(id => byId.get(id)?.type ?? null)} onRemove={i => onChange(selected.filter((_, j) => j !== i))} />
      )}
      <div style={{ position: 'relative' }}>
        <input
          value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault()
              if (matches[0] && (exact || !q || matches[0].libelle.toLowerCase() === q)) add(matches[0].id)
              else if (q && !exact) create()
            }
            if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false) }
          }}
          placeholder="Rechercher une notion ou un objectif…"
          style={{ ...input, width: '100%' }}
        />
        {open && (matches.length > 0 || (q && !exact)) && (
          <ul style={{ position: 'absolute', zIndex: 10, top: 'calc(100% + 4px)', left: 0, right: 0, maxHeight: 220, overflowY: 'auto', margin: 0, padding: '0.3rem', listStyle: 'none', borderRadius: '0.6rem', background: '#1f0d35', border: '1px solid rgba(255,255,255,0.15)', boxShadow: '0 12px 30px rgba(0,0,0,0.45)' }}>
            {matches.map((n, i) => (
              <li key={n.id}>
                {(i === 0 || rang(matches[i - 1]) !== rang(n)) && (
                  <div style={{ padding: '0.45rem 0.7rem 0.2rem', fontSize: '0.62rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'rgba(255,255,255,0.35)' }}>
                    {TYPES_NOTION[rang(n)].pluriel}
                  </div>
                )}
                <button type="button" onClick={() => add(n.id)} className="hover:bg-white/10" style={pickerItem}>{n.libelle}</button>
              </li>
            ))}
            {q && !exact && (
              <li>
                <button type="button" onClick={create} disabled={creating} className="hover:bg-white/10" style={{ ...pickerItem, color: '#cf3594' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: 'middle', marginRight: 6 }}>add</span>
                  {creating ? 'Création…' : `Créer « ${query.trim()} »`}
                </button>
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  )
}

/** Minuscules sans accents, pour une recherche tolérante (« echauffement » trouve « Échauffement »). */
export function normaliser(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

/**
 * Liste déroulante avec recherche : on tape pour filtrer, ↑/↓ pour se déplacer, Entrée pour choisir.
 * Avec onCreate, propose aussi de créer l'élément tapé quand aucun ne porte exactement ce nom.
 */
export function SearchSelect({ id, options, onSelect, onCreate, placeholder, style }: {
  id?: string
  options: { id: string; label: string; keywords?: string }[] // keywords : texte cherchable en plus du libellé, non affiché
  onSelect: (id: string) => void
  onCreate?: (label: string) => Promise<boolean> // true si créé (le champ est alors vidé)
  placeholder: string
  style?: React.CSSProperties
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [creating, setCreating] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const q = normaliser(query)
  const matches = q ? options.filter(o => normaliser(`${o.label} ${o.keywords ?? ''}`).includes(q)) : options
  const peutCreer = !!onCreate && !!q && !options.some(o => normaliser(o.label) === q)
  const total = matches.length + (peutCreer ? 1 : 0)

  // Garde l'élément actif visible pendant la navigation au clavier
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  function choisir(optionId: string) {
    onSelect(optionId)
    setQuery('')
    setActive(0)
    setOpen(false)
  }

  async function creer() {
    if (!onCreate || creating) return
    setCreating(true)
    const ok = await onCreate(query.trim())
    setCreating(false)
    if (ok) { setQuery(''); setOpen(false) }
  }

  const listId = `${id ?? 'search-select'}-liste`
  return (
    <div ref={boxRef} style={{ position: 'relative', ...style }}>
      <input
        id={id}
        role="combobox"
        aria-expanded={open && total > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && total > 0 ? `${listId}-${active}` : undefined}
        value={query}
        onChange={e => { setQuery(e.target.value); setActive(0); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onKeyDown={e => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(a => Math.min(a + 1, total - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
          else if (e.key === 'Enter') {
            e.preventDefault()
            if (active < matches.length && matches[active]) choisir(matches[active].id)
            else if (peutCreer) creer()
          } else if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false) }
        }}
        placeholder={placeholder}
        autoComplete="off"
        style={{ ...input, width: '100%', padding: '0.45rem 0.7rem', fontSize: '0.8rem' }}
      />
      {open && total > 0 && (
        <ul ref={listRef} id={listId} role="listbox" style={{ position: 'absolute', zIndex: 20, top: 'calc(100% + 4px)', left: 0, right: 0, maxHeight: 260, overflowY: 'auto', margin: 0, padding: '0.3rem', listStyle: 'none', borderRadius: '0.6rem', background: '#1f0d35', border: '1px solid rgba(255,255,255,0.15)', boxShadow: '0 12px 30px rgba(0,0,0,0.45)' }}>
          {matches.map((o, i) => (
            <li key={o.id} id={`${listId}-${i}`} role="option" aria-selected={i === active} data-index={i}>
              <button type="button" tabIndex={-1} onMouseEnter={() => setActive(i)} onClick={() => choisir(o.id)} style={{ ...pickerItem, fontSize: '0.82rem', background: i === active ? 'rgba(255,255,255,0.1)' : 'transparent' }}>
                {o.label}
              </button>
            </li>
          ))}
          {peutCreer && (
            <li id={`${listId}-${matches.length}`} role="option" aria-selected={active === matches.length} data-index={matches.length}>
              <button type="button" tabIndex={-1} onMouseEnter={() => setActive(matches.length)} onClick={creer} disabled={creating} style={{ ...pickerItem, fontSize: '0.82rem', color: '#cf3594', background: active === matches.length ? 'rgba(255,255,255,0.1)' : 'transparent' }}>
                <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 16, verticalAlign: 'middle', marginRight: 6 }}>add</span>
                {creating ? 'Création…' : `Créer « ${query.trim()} »`}
              </button>
            </li>
          )}
        </ul>
      )}
      {open && q && total === 0 && (
        <div style={{ position: 'absolute', zIndex: 20, top: 'calc(100% + 4px)', left: 0, right: 0, padding: '0.6rem 0.8rem', borderRadius: '0.6rem', background: '#1f0d35', border: '1px solid rgba(255,255,255,0.15)', fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)' }}>
          Aucun résultat
        </div>
      )}
    </div>
  )
}

const pickerItem: React.CSSProperties = {
  display: 'block', width: '100%', padding: '0.5rem 0.7rem', borderRadius: '0.45rem', border: 'none',
  background: 'transparent', color: '#fff', fontSize: '0.85rem', fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer',
}
export interface ConfirmRequest {
  title: string
  message: string
  confirmLabel?: string
  onConfirm: () => Promise<void> | void
}

/** Modale de confirmation (remplace window.confirm) — destinée aux suppressions. */
export function ConfirmDialog({ request, onClose }: { request: ConfirmRequest; onClose: () => void }) {
  const [busy, setBusy] = useState(false)

  async function confirm() {
    setBusy(true)
    await request.onConfirm()
    setBusy(false)
    onClose()
  }

  return (
    <Modal title={request.title} onClose={busy ? () => {} : onClose}>
      <p style={{ fontSize: '0.9rem', lineHeight: 1.6, color: 'rgba(255,255,255,0.8)', whiteSpace: 'pre-wrap', margin: 0 }}>{request.message}</p>
      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
        <button type="button" onClick={onClose} disabled={busy} style={btnGhost} autoFocus>Annuler</button>
        <button type="button" onClick={confirm} disabled={busy} style={btnDanger}>
          <span className="material-symbols-outlined" style={{ fontSize: 17 }}>delete</span>
          {busy ? 'Suppression…' : request.confirmLabel ?? 'Supprimer'}
        </button>
      </div>
    </Modal>
  )
}

export const btnDanger: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
  padding: '0.6rem 1.1rem', borderRadius: '0.75rem', border: '1px solid rgba(248,113,113,0.5)',
  background: 'rgba(248,113,113,0.15)', color: '#f87171',
  fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
}

/** Dernière cellule d'une ligne de tableau cliquable : corbeille (si onDelete) + flèche d'ouverture. */
export function RowActions({ onDelete, deleteTitle = 'Supprimer' }: { onDelete?: () => void; deleteTitle?: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.1rem' }}>
      {onDelete && (
        // stopPropagation : le clic / Entrée ne doit pas ouvrir la ligne
        <span onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
          <IconButton icon="delete" title={deleteTitle} danger onClick={onDelete} />
        </span>
      )}
      <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'rgba(255,255,255,0.35)' }}>chevron_right</span>
    </span>
  )
}

/** Largeur de la colonne d'actions selon la présence du bouton de suppression. */
export const rowActionsWidth = (withDelete: boolean) => (withDelete ? '4.75rem' : '2.5rem')

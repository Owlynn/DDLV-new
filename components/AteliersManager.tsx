'use client'

import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase-client'
import { card } from '@/components/eleve/ui'
import { Modal, Field, ConfirmDialog, creditExercice, RowActions, rowActionsWidth, IconButton, SearchSelect, FilterPill, type ConfirmRequest, input, btnAccent, btnGhost, th, td } from '@/components/ManagerUI'
import { ExerciceForm } from '@/components/ExercicesManager'
import { EXERCICE_COLUMNS, fetchNotions, notionLabels, type Exercice, type Notion } from '@/lib/suivi'
import {
  ATELIER_COLUMNS, DUREE_EXERCICE_DEFAUT, DUREE_PAUSE_DEFAUT,
  estUnJeu, formatDuree, formatHeure, horaires, idEtiquetteJeu,
  type Atelier, type ElementDeroule,
} from '@/lib/ateliers'

// Élément du déroulé côté écran : une clé stable pour React et le glisser-déposer (retirée à l'enregistrement).
type Element = ElementDeroule & { _k: string }
type Draft = Omit<Atelier, 'id' | 'deroule'> & { id?: string; deroule: Element[] }

let compteur = 0
const cle = () => `el-${++compteur}`

const emptyDraft = (): Draft => ({ titre: '', description: '', date: null, heure_debut: '10:00', deroule: [] })

function versDraft(a: Atelier): Draft {
  return { ...a, description: a.description ?? '', heure_debut: a.heure_debut?.slice(0, 5) ?? null, deroule: a.deroule.map(el => ({ ...el, _k: cle() })) }
}

function versLigne(d: Draft) {
  return {
    titre: d.titre.trim(),
    description: d.description?.trim() || null,
    date: d.date || null,
    heure_debut: d.heure_debut || null,
    deroule: d.deroule.map(({ _k, ...el }) => (el.type === 'exercice' && !el.note?.trim() ? { type: el.type, exercice_id: el.exercice_id, duree: el.duree } : el)),
  }
}

const pdfUrl = (id: string) => `/admin/ateliers/${id}/pdf`

/** Préparation des ateliers ponctuels : liste, puis éditeur avec le déroulé de la journée en timeline. */
export default function AteliersManager() {
  const [ateliers, setAteliers] = useState<Atelier[]>([])
  const [exercices, setExercices] = useState<Exercice[]>([])
  const [notions, setNotions] = useState<Notion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [edition, setEdition] = useState<Draft | null>(null)
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null)

  async function load() {
    setError('')
    const [a, e, n] = await Promise.all([
      supabase.from('ateliers').select(ATELIER_COLUMNS).order('date', { ascending: false, nullsFirst: true }),
      supabase.from('exercices').select(EXERCICE_COLUMNS).order('titre'),
      fetchNotions(),
    ])
    if (a.error || e.error) setError((a.error ?? e.error)!.message)
    setAteliers((a.data ?? []) as Atelier[])
    setExercices((e.data ?? []) as Exercice[])
    setNotions(n)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  function askRemove(a: Atelier) {
    setConfirmReq({
      title: 'Supprimer cet atelier ?',
      message: `« ${a.titre} » et son déroulé seront définitivement supprimés.\nLes exercices restent dans la bibliothèque.`,
      onConfirm: async () => {
        const { error } = await supabase.from('ateliers').delete().eq('id', a.id)
        if (error) { setError(`Suppression impossible : ${error.message}`); return }
        setEdition(null)
        load()
      },
    })
  }

  if (edition) {
    return (
      <>
        <AtelierEditor
          initial={edition}
          exercices={exercices}
          notions={notions}
          onExercicesChange={async () => {
            const [e, n] = await Promise.all([supabase.from('exercices').select(EXERCICE_COLUMNS).order('titre'), fetchNotions()])
            setExercices((e.data ?? []) as Exercice[])
            setNotions(n)
          }}
          onNotionCreated={n => setNotions(list => [...list, n].sort((a, b) => a.libelle.localeCompare(b.libelle)))}
          onClose={() => { setEdition(null); load() }}
          onDelete={id => askRemove(ateliers.find(a => a.id === id) ?? { id, titre: edition.titre } as Atelier)}
        />
        {confirmReq && <ConfirmDialog request={confirmReq} onClose={() => setConfirmReq(null)} />}
      </>
    )
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <div style={{ marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginBottom: '0.3rem' }}>Ateliers</h2>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem' }}>Préparer le déroulé d'un atelier ponctuel : jeux, exercices et pauses, dans l'ordre de la journée.</p>
        </div>
        <button onClick={() => setEdition(emptyDraft())} style={btnAccent}>
          <span className="material-symbols-outlined" style={{ fontSize: 17 }}>add</span>
          Nouvel atelier
        </button>
      </div>

      {error && <p style={{ color: '#f87171', fontSize: '0.85rem', marginBottom: '1rem' }}>{error}</p>}

      {loading ? (
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem' }}>Chargement…</p>
      ) : ateliers.length === 0 ? (
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.9rem' }}>Aucun atelier pour le moment.</p>
      ) : (
        <div style={{ ...card, padding: 0 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
            <thead>
              <tr style={{ textAlign: 'left' }}>
                <th style={{ ...th, width: '8.5rem' }}>Date</th>
                <th style={th}>Atelier</th>
                <th className="hidden sm:table-cell" style={{ ...th, width: '9rem' }}>Horaires</th>
                <th className="hidden md:table-cell" style={{ ...th, width: '6.5rem' }}>Éléments</th>
                <th style={{ ...th, width: rowActionsWidth(true) }} aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {ateliers.map(a => {
                const h = horaires(a)
                const debut = h.starts[0] ?? null
                const open = () => setEdition(versDraft(a))
                return (
                  <tr
                    key={a.id}
                    onClick={open}
                    onKeyDown={ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open() } }}
                    tabIndex={0}
                    className="hover:bg-white/5 focus-visible:bg-white/5 outline-none"
                    style={{ cursor: 'pointer', borderTop: '1px solid rgba(255,255,255,0.07)', transition: 'background 0.15s' }}
                  >
                    <td style={{ ...td, color: 'rgba(255,255,255,0.7)' }}>{a.date ? new Date(`${a.date}T12:00:00`).toLocaleDateString('fr-FR') : '—'}</td>
                    <td style={{ ...td, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.titre}</td>
                    <td className="hidden sm:table-cell" style={{ ...td, color: 'rgba(255,255,255,0.6)' }}>
                      {debut != null && h.fin != null && a.deroule.length ? `${formatHeure(debut)} – ${formatHeure(h.fin)}` : h.total ? formatDuree(h.total) : '—'}
                    </td>
                    <td className="hidden md:table-cell" style={{ ...td, color: 'rgba(255,255,255,0.55)' }}>{a.deroule.length || '—'}</td>
                    <td style={{ ...td, textAlign: 'right', padding: '0.5rem 0.75rem' }}>
                      <RowActions onDelete={() => askRemove(a)} deleteTitle="Supprimer cet atelier" />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {confirmReq && <ConfirmDialog request={confirmReq} onClose={() => setConfirmReq(null)} />}
    </div>
  )
}

/* ── Éditeur d'un atelier ─────────────────────────────── */

function AtelierEditor({ initial, exercices, notions, onExercicesChange, onNotionCreated, onClose, onDelete }: {
  initial: Draft
  exercices: Exercice[]
  notions: Notion[]
  onExercicesChange: () => Promise<void>
  onNotionCreated: (n: Notion) => void
  onClose: () => void
  onDelete: (id: string) => void
}) {
  const [draft, setDraft] = useState<Draft>(initial)
  const [saved, setSaved] = useState(() => JSON.stringify(versLigne(initial)))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [jeuxSeulement, setJeuxSeulement] = useState(false)
  const [exerciceOuvert, setExerciceOuvert] = useState<Exercice | null>(null)
  const [quitter, setQuitter] = useState(false)

  const dirty = JSON.stringify(versLigne(draft)) !== saved
  const update = (patch: Partial<Draft>) => { setInfo(''); setDraft(d => ({ ...d, ...patch })) }
  const setDeroule = (fn: (els: Element[]) => Element[]) => { setInfo(''); setDraft(d => ({ ...d, deroule: fn(d.deroule) })) }

  // Prévenir avant de fermer l'onglet avec des modifications non enregistrées
  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  const exById = new Map(exercices.map(e => [e.id, e]))
  const notionById = new Map(notions.map(n => [n.id, n]))
  const idJeu = idEtiquetteJeu(notions)

  async function save(): Promise<string | null> {
    const row = versLigne(draft)
    if (!row.titre) { setError("Le titre de l'atelier est obligatoire."); return null }
    setSaving(true)
    setError('')
    const payload = { ...row, updated_at: new Date().toISOString() }
    const res = draft.id
      ? await supabase.from('ateliers').update(payload).eq('id', draft.id).select('id').single()
      : await supabase.from('ateliers').insert(payload).select('id').single()
    setSaving(false)
    if (res.error) { setError(res.error.message); return null }
    const id = res.data.id as string
    setDraft(d => ({ ...d, id }))
    setSaved(JSON.stringify(row))
    setInfo('Atelier enregistré.')
    return id
  }

  async function exporterPdf() {
    // Ouvre l'onglet tout de suite (sinon le navigateur peut bloquer la fenêtre ouverte après l'enregistrement)
    const w = window.open('', '_blank')
    const id = dirty || !draft.id ? await save() : draft.id
    if (!id) { w?.close(); return }
    if (w) w.location.href = pdfUrl(id)
    else window.location.href = pdfUrl(id)
  }

  function ajouterExercice(exerciceId: string) {
    setDeroule(els => [...els, { _k: cle(), type: 'exercice', exercice_id: exerciceId, duree: DUREE_EXERCICE_DEFAUT }])
  }

  async function creerExercice(titre: string) {
    // Créé depuis le filtre « Jeux » : l'exercice reçoit directement l'étiquette Jeu
    const { data, error } = await supabase
      .from('exercices')
      .insert({ titre, notions_objectifs: jeuxSeulement && idJeu ? [idJeu] : [] })
      .select(EXERCICE_COLUMNS)
      .single()
    if (error) { setError(`Création impossible : ${error.message}`); return false }
    await onExercicesChange()
    ajouterExercice((data as Exercice).id)
    return true
  }

  function deplacer(from: number, to: number) {
    setDeroule(els => {
      if (to < 0 || to >= els.length || from === to) return els
      const copy = [...els]
      const [el] = copy.splice(from, 1)
      copy.splice(to, 0, el)
      return copy
    })
  }

  /* Glisser-déposer (souris) : on ne peut attraper un élément que par sa poignée */
  const [attrape, setAttrape] = useState<number | null>(null)
  const [cible, setCible] = useState<number | null>(null)
  const poigneeActive = useRef<number | null>(null)

  const { starts, fin, total } = horaires(draft)
  const totalPauses = draft.deroule.filter(el => el.type === 'pause').reduce((s, el) => s + (el.duree || 0), 0)

  const options = exercices
    .filter(e => !jeuxSeulement || estUnJeu(e, idJeu))
    .map(e => ({ id: e.id, label: estUnJeu(e, idJeu) ? `${e.titre}  · Jeu` : e.titre, keywords: notionLabels(e, notionById).join(' ') }))

  return (
    <div style={{ maxWidth: 900 }}>
      {/* En-tête */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem' }}>
        <button type="button" onClick={() => (dirty ? setQuitter(true) : onClose())} style={{ ...btnGhost, padding: '0.5rem 0.8rem' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 17 }}>arrow_back</span>
          Ateliers
        </button>
        <span style={{ flex: 1 }} />
        {draft.id && (
          <button type="button" onClick={() => onDelete(draft.id!)} style={{ ...btnGhost, color: '#f87171', borderColor: 'rgba(248,113,113,0.35)' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 17 }}>delete</span>
            Supprimer
          </button>
        )}
        <button type="button" onClick={exporterPdf} disabled={saving} style={btnGhost}>
          <span className="material-symbols-outlined" style={{ fontSize: 17 }}>picture_as_pdf</span>
          Exporter en PDF
        </button>
        <button type="button" onClick={save} disabled={saving || (!dirty && !!draft.id)} style={{ ...btnAccent, opacity: saving || (!dirty && draft.id) ? 0.55 : 1 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 17 }}>save</span>
          {saving ? 'Enregistrement…' : dirty || !draft.id ? 'Enregistrer' : 'Enregistré'}
        </button>
      </div>

      {error && <p style={{ color: '#f87171', fontSize: '0.85rem', marginBottom: '1rem' }}>{error}</p>}
      {info && !dirty && <p style={{ color: '#86efac', fontSize: '0.85rem', marginBottom: '1rem' }}>{info}</p>}

      {/* Infos de l'atelier */}
      <div style={{ ...card, overflow: 'visible', display: 'flex', flexDirection: 'column', gap: '1.1rem', marginBottom: '1.5rem' }}>
        <Field label="Titre de l'atelier">
          <input value={draft.titre} onChange={e => update({ titre: e.target.value })} autoFocus={!draft.id} placeholder="Ex. : Stage impro vocale – MJC des Minimes" style={{ ...input, fontSize: '1rem' }} />
        </Field>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
          <Field label="Date">
            <input type="date" value={draft.date ?? ''} onChange={e => update({ date: e.target.value || null })} style={input} />
          </Field>
          <Field label="Heure de début">
            <input type="time" value={draft.heure_debut ?? ''} onChange={e => update({ heure_debut: e.target.value || null })} style={input} />
          </Field>
        </div>
        <Field label="Description">
          <textarea value={draft.description ?? ''} onChange={e => update({ description: e.target.value })} rows={3} placeholder="Thème, public, intention de la journée…" style={{ ...input, resize: 'vertical', lineHeight: 1.5 }} />
        </Field>
      </div>

      {/* Déroulé */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '1rem' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 600, margin: 0 }}>Déroulé de la journée</h3>
        {draft.deroule.length > 0 && (
          <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)' }}>
            {fin != null && starts[0] != null ? `${formatHeure(starts[0])} → ${formatHeure(fin)} · ` : ''}
            {formatDuree(total)}{totalPauses ? ` dont ${formatDuree(totalPauses)} de pause` : ''}
          </span>
        )}
      </div>

      <div style={{ position: 'relative' }}>
        {draft.deroule.length === 0 && (
          <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.88rem', margin: '0 0 1rem' }}>
            Ajoutez des jeux, des exercices et des pauses ci-dessous : ils s'enchaînent dans l'ordre, et les horaires se calculent à partir de l'heure de début.
          </p>
        )}

        {draft.deroule.map((el, i) => {
          const ex = el.type === 'exercice' ? exById.get(el.exercice_id) : undefined
          const jeu = estUnJeu(ex, idJeu)
          const couleur = el.type === 'pause' ? 'rgba(255,255,255,0.35)' : jeu ? '#f2b84b' : '#cf3594'
          const estCible = cible === i && attrape !== null && attrape !== i
          return (
            <div
              key={el._k}
              draggable={attrape === i}
              onDragStart={e => { if (poigneeActive.current !== i) { e.preventDefault(); return } e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)) }}
              onDragOver={e => { if (attrape === null) return; e.preventDefault(); setCible(i) }}
              onDrop={e => { e.preventDefault(); if (attrape !== null) deplacer(attrape, i); setAttrape(null); setCible(null) }}
              onDragEnd={() => { setAttrape(null); setCible(null); poigneeActive.current = null }}
              style={{ display: 'grid', gridTemplateColumns: '3.6rem 1.5rem 1fr', alignItems: 'stretch', opacity: attrape === i ? 0.4 : 1 }}
            >
              {/* Heure */}
              <div style={{ paddingTop: '0.95rem', fontSize: '0.85rem', fontWeight: 600, color: 'rgba(255,255,255,0.8)', fontVariantNumeric: 'tabular-nums' }}>
                {starts[i] != null ? formatHeure(starts[i]!) : ''}
              </div>
              {/* Ligne verticale + point */}
              <div style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
                <div style={{ position: 'absolute', top: 0, bottom: 0, width: 2, background: 'rgba(255,255,255,0.12)' }} />
                <div style={{ position: 'relative', marginTop: '1.05rem', width: 12, height: 12, borderRadius: 999, background: couleur, boxShadow: `0 0 0 4px ${el.type === 'pause' ? 'rgba(255,255,255,0.06)' : `${couleur}33`}` }} />
              </div>
              {/* Carte */}
              <div style={{ padding: '0 0 0.75rem 0.4rem' }}>
                <div style={{
                  ...card, overflow: 'visible', padding: '0.7rem 0.75rem 0.7rem 0.4rem',
                  display: 'flex', alignItems: 'flex-start', gap: '0.4rem',
                  background: el.type === 'pause' ? 'rgba(255,255,255,0.025)' : card.background,
                  border: `1px ${el.type === 'pause' ? 'dashed' : 'solid'} ${estCible ? '#cf3594' : el.type === 'exercice' && jeu ? 'rgba(242,184,75,0.35)' : 'rgba(255,255,255,0.12)'}`,
                }}>
                  <span
                    className="material-symbols-outlined hidden md:inline"
                    title="Glisser pour déplacer"
                    onMouseDown={() => { poigneeActive.current = i; setAttrape(i) }}
                    onMouseUp={() => { poigneeActive.current = null; setAttrape(null) }}
                    style={{ fontSize: 20, color: 'rgba(255,255,255,0.35)', cursor: 'grab', paddingTop: '0.35rem', userSelect: 'none' }}
                  >drag_indicator</span>

                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {el.type === 'exercice' ? (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', minHeight: '2rem' }}>
                          {ex ? (
                            <button type="button" onClick={() => setExerciceOuvert(ex)} title="Voir / modifier l'exercice" className="hover:underline" style={{ border: 'none', background: 'none', padding: 0, color: '#fff', fontSize: '0.95rem', fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', textAlign: 'left' }}>
                              {ex.titre}
                            </button>
                          ) : (
                            <span style={{ color: 'rgba(255,255,255,0.4)', fontStyle: 'italic', fontSize: '0.9rem' }}>Exercice introuvable</span>
                          )}
                          {ex && creditExercice(ex) && <span style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.4)' }}>{creditExercice(ex)}</span>}
                          {jeu && <span style={{ fontSize: '0.68rem', fontWeight: 600, padding: '0.1rem 0.5rem', borderRadius: 999, color: '#f2b84b', border: '1px solid rgba(242,184,75,0.5)', background: 'rgba(242,184,75,0.12)' }}>Jeu</span>}
                        </div>
                        <input
                          value={el.note ?? ''}
                          onChange={e => setDeroule(els => els.map((x, j) => (j === i && x.type === 'exercice' ? { ...x, note: e.target.value } : x)))}
                          placeholder="Note pour cet atelier (facultatif)"
                          aria-label="Note pour cet atelier"
                          style={{ ...input, padding: '0.35rem 0.6rem', fontSize: '0.8rem', background: 'transparent', borderColor: 'rgba(255,255,255,0.08)' }}
                        />
                      </>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: 19, color: 'rgba(255,255,255,0.5)' }}>coffee</span>
                        <input
                          value={el.libelle}
                          onChange={e => setDeroule(els => els.map((x, j) => (j === i && x.type === 'pause' ? { ...x, libelle: e.target.value } : x)))}
                          placeholder="Pause"
                          aria-label="Libellé de la pause"
                          style={{ ...input, flex: 1, padding: '0.4rem 0.6rem', fontStyle: 'italic' }}
                        />
                      </div>
                    )}
                  </div>

                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.78rem', color: 'rgba(255,255,255,0.5)', paddingTop: '0.15rem' }}>
                    <input
                      type="number"
                      min={0}
                      step={5}
                      value={el.duree}
                      onChange={e => setDeroule(els => els.map((x, j) => (j === i ? { ...x, duree: Math.max(0, Math.round(Number(e.target.value) || 0)) } : x)))}
                      aria-label="Durée en minutes"
                      style={{ ...input, width: '4.2rem', padding: '0.35rem 0.5rem', textAlign: 'right' }}
                    />
                    min
                  </label>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div style={{ display: 'flex' }}>
                      <IconButton icon="arrow_upward" title="Monter" onClick={() => deplacer(i, i - 1)} disabled={i === 0} />
                      <IconButton icon="arrow_downward" title="Descendre" onClick={() => deplacer(i, i + 1)} disabled={i === draft.deroule.length - 1} />
                    </div>
                    <IconButton icon="close" title="Retirer du déroulé" danger onClick={() => setDeroule(els => els.filter((_, j) => j !== i))} />
                  </div>
                </div>
              </div>
            </div>
          )
        })}

        {/* Fin de journée */}
        {draft.deroule.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: '3.6rem 1.5rem 1fr', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'rgba(255,255,255,0.8)', fontVariantNumeric: 'tabular-nums' }}>{fin != null ? formatHeure(fin) : ''}</div>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={{ width: 12, height: 12, borderRadius: 3, background: '#5b2ab5', transform: 'rotate(45deg)' }} />
            </div>
            <div style={{ paddingLeft: '0.4rem', fontSize: '0.85rem', color: 'rgba(255,255,255,0.55)' }}>Fin de l'atelier</div>
          </div>
        )}
      </div>

      {/* Ajouter */}
      <div style={{ ...card, overflow: 'visible', padding: '1rem 1.1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
          <span style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'rgba(255,255,255,0.4)' }}>Ajouter au déroulé</span>
          <span style={{ flex: 1 }} />
          <FilterPill active={!jeuxSeulement} onClick={() => setJeuxSeulement(false)} color="#cf3594">Tout</FilterPill>
          <FilterPill active={jeuxSeulement} onClick={() => setJeuxSeulement(true)} color="#f2b84b">Jeux seulement</FilterPill>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
          <SearchSelect
            id="atelier-ajout-exercice"
            options={options}
            onSelect={ajouterExercice}
            onCreate={creerExercice}
            placeholder={jeuxSeulement ? 'Chercher ou créer un jeu…' : 'Chercher ou créer un jeu / exercice…'}
            style={{ flex: 1, minWidth: 220 }}
          />
          <button type="button" onClick={() => setDeroule(els => [...els, { _k: cle(), type: 'pause', libelle: 'Pause', duree: DUREE_PAUSE_DEFAUT }])} style={{ ...btnGhost, padding: '0.45rem 0.9rem' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 17 }}>coffee</span>
            Ajouter une pause
          </button>
        </div>
        {!idJeu && (
          <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)', margin: 0 }}>
            L'étiquette « Jeu » n'existe pas encore : créez-la dans Réglages → Étiquettes des exercices (ou exécutez la migration des ateliers).
          </p>
        )}
      </div>

      {exerciceOuvert && (
        <Modal title="Modifier l'exercice" onClose={() => setExerciceOuvert(null)}>
          <ExerciceForm
            draft={{ ...exerciceOuvert, description: exerciceOuvert.description ?? '' }}
            usedIn={0}
            notions={notions}
            onNotionCreated={onNotionCreated}
            onCancel={() => setExerciceOuvert(null)}
            onSaved={async () => { setExerciceOuvert(null); await onExercicesChange() }}
          />
        </Modal>
      )}

      {quitter && (
        <Modal title="Modifications non enregistrées" onClose={() => setQuitter(false)}>
          <p style={{ fontSize: '0.9rem', lineHeight: 1.6, color: 'rgba(255,255,255,0.8)', margin: 0 }}>Enregistrer l'atelier avant de revenir à la liste ?</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
            <button type="button" onClick={() => { setQuitter(false); onClose() }} style={btnGhost}>Quitter sans enregistrer</button>
            <button type="button" onClick={async () => { if (await save()) { setQuitter(false); onClose() } else setQuitter(false) }} style={btnAccent} autoFocus>Enregistrer</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase-client'
import { card } from '@/components/eleve/ui'
import { ConfirmDialog, Field, FilterPill, IconButton, Modal, btnAccent, btnDanger, btnGhost, input, normaliser } from '@/components/ManagerUI'

// Outils → Bibliothèque de gestes : une carte par action, et pour chacune le geste selon le langage
// (Vocal Painting, Rythme Signé…). « Notre groupe » passe toujours en premier. Dans /admin (`admin`) : ajout, modification, brouillons.

interface Variante { source: string; geste: string; lien: string }
interface Geste { id: string; titre: string; sens: string; categorie: string; variantes: Variante[]; publiee: boolean; ordre: number }

const NOTRE = 'Notre groupe'
const COULEURS: Record<string, string> = { [NOTRE]: '#f07cc0', 'Vocal Painting': '#4db8c8', 'Rythme Signé': '#f0a830', Soundpainting: '#b39bec', Batucada: '#7fcf8a' }
const couleur = (s: string) => COULEURS[s] ?? '#82b4ff'
const VIDE: Geste = { id: '', titre: '', sens: '', categorie: '', variantes: [{ source: NOTRE, geste: '', lien: '' }], publiee: true, ordre: 0 }
const doux = 'rgba(255,255,255,0.64)'
const trier = (v: Variante[]) => [...v].sort((a, b) => +(b.source === NOTRE) - +(a.source === NOTRE))

export default function GestesFocus({ admin = false }: { admin?: boolean }) {
  const [gestes, setGestes] = useState<Geste[]>([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [recherche, setRecherche] = useState('')
  const [source, setSource] = useState('')
  const [edition, setEdition] = useState<Geste | null>(null)

  async function charger() {
    let r = supabase.from('focus_gestes').select('id, titre, sens, categorie, variantes, publiee, ordre').order('ordre').order('created_at')
    if (!admin) r = r.eq('publiee', true)
    const { data, error } = await r
    setErreur(error ? `Chargement impossible : ${error.message}` : '')
    setGestes((data ?? []) as Geste[])
    setChargement(false)
  }
  useEffect(() => { charger() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const rubrique = (g: Geste) => g.categorie.trim() || 'Autres'
  const categories = [...new Set(gestes.map(rubrique))]
  const sources = [...new Set(gestes.flatMap(g => trier(g.variantes).map(v => v.source)))].filter(Boolean)
  const q = normaliser(recherche)
  const visibles = gestes.filter(g => (!source || g.variantes.some(v => v.source === source))
    && (!q || normaliser(`${g.titre} ${g.sens} ${g.variantes.map(v => v.geste).join(' ')}`).includes(q)))

  return (
    <div style={{ color: '#fff', maxWidth: 1200 }}>
      {admin && (
        <button type="button" style={{ ...btnAccent, marginBottom: '1.25rem' }} onClick={() => setEdition({ ...VIDE, ordre: Math.max(0, ...gestes.map(g => g.ordre)) + 1 })}>
          <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 19 }}>add</span>Ajouter un geste
        </button>
      )}
      {erreur && <div role="alert" style={{ color: '#fca5a5', fontSize: '0.88rem', marginBottom: '1rem' }}>{erreur}</div>}
      {chargement ? <div style={{ color: doux }}>Chargement…</div> : (
        <>
          <div role="search" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center', marginBottom: '1.5rem' }}>
            <input type="search" value={recherche} onChange={e => setRecherche(e.target.value)} placeholder="Rechercher un geste…" aria-label="Rechercher un geste" style={{ ...input, flex: '1 1 220px', maxWidth: 300, fontSize: '1rem' }} />
            <FilterPill active={!source} color="#ffffff" onClick={() => setSource('')}>Tous</FilterPill>
            {sources.map(s => <FilterPill key={s} active={source === s} color={couleur(s)} onClick={() => setSource(source === s ? '' : s)}>{s}</FilterPill>)}
          </div>
          {visibles.length === 0 && !erreur && <div style={{ color: doux }}>Aucun geste ne correspond.</div>}
          {categories.map(c => {
            const liste = visibles.filter(g => rubrique(g) === c)
            return liste.length > 0 && (
              <section key={c} aria-label={c} style={{ marginBottom: '2rem' }}>
                <h3 style={{ fontSize: '1.08rem', fontWeight: 600, color: '#e79bd0', marginBottom: '0.8rem' }}>{c}</h3>
                <ul style={{ listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: '1rem', alignItems: 'start' }}>
                  {liste.map(g => (
                    <li key={g.id} style={{ ...card, padding: '1.1rem 1.2rem' }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <h4 style={{ flex: 1, minWidth: 0, fontSize: '1.08rem', fontWeight: 600, lineHeight: 1.3 }}>{g.titre}</h4>
                        {admin && <IconButton icon="edit" title={`Modifier « ${g.titre} »`} onClick={() => setEdition(g)} />}
                      </div>
                      {!g.publiee && <span style={{ display: 'inline-block', marginTop: '0.3rem', padding: '0.15rem 0.6rem', borderRadius: 999, fontSize: '0.72rem', color: '#f0a830', border: '1px solid rgba(240,168,48,0.5)' }}>Brouillon</span>}
                      {g.sens.trim() && <div style={{ marginTop: '0.3rem', fontSize: '0.9rem', lineHeight: 1.5, color: doux }}>{g.sens}</div>}
                      <ul style={{ listStyle: 'none', display: 'grid', gap: '0.7rem', marginTop: '0.9rem' }}>
                        {trier(g.variantes).filter(v => !source || v.source === source).map((v, i) => (
                          <li key={i} style={{ paddingLeft: '0.8rem', borderLeft: `3px solid ${couleur(v.source)}` }}>
                            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: couleur(v.source) }}>{v.source}</div>
                            <div style={{ fontSize: '0.93rem', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{v.geste.trim() || (admin ? 'À décrire' : '')}</div>
                            {/^https?:\/\//.test(v.lien) && <a href={v.lien} target="_blank" rel="noopener noreferrer" aria-label={`Voir le geste : ${g.titre}, ${v.source}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.35rem 0', fontSize: '0.85rem', color: '#fff', textDecoration: 'underline', textUnderlineOffset: 3 }}><span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 17 }}>play_circle</span>Voir</a>}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </>
      )}
      {edition && <Formulaire geste={edition} categories={categories.filter(c => c !== 'Autres')} sources={[...new Set([NOTRE, ...Object.keys(COULEURS), ...sources])]} onFermer={() => setEdition(null)} onFait={() => { setEdition(null); charger() }} />}
    </div>
  )
}

function Formulaire({ geste, categories, sources, onFermer, onFait }: { geste: Geste; categories: string[]; sources: string[]; onFermer: () => void; onFait: () => void }) {
  const [g, setG] = useState(geste)
  const [occupe, setOccupe] = useState(false)
  const [erreur, setErreur] = useState('')
  const [aSupprimer, setASupprimer] = useState(false)
  const changer = (m: Partial<Geste>) => setG(x => ({ ...x, ...m }))
  const changerVariante = (i: number, m: Partial<Variante>) => changer({ variantes: g.variantes.map((v, k) => (k === i ? { ...v, ...m } : v)) })
  const champ: React.CSSProperties = { ...input, width: '100%', fontSize: '1rem' }

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault()
    if (!g.titre.trim() || occupe) return
    setOccupe(true); setErreur('')
    const variantes = g.variantes.map(v => ({ source: v.source.trim(), geste: v.geste.trim(), lien: v.lien.trim() })).filter(v => v.source && (v.geste || v.lien))
    const ligne = { titre: g.titre.trim(), sens: g.sens.trim(), categorie: g.categorie.trim(), variantes, publiee: g.publiee, ordre: g.ordre }
    const { data, error } = g.id
      ? await supabase.from('focus_gestes').update(ligne).eq('id', g.id).select('id')
      : await supabase.from('focus_gestes').insert(ligne).select('id')
    setOccupe(false)
    if (error || !data?.length) { setErreur(`Enregistrement impossible : ${error?.message ?? 'accès refusé'}`); return }
    onFait()
  }
  async function supprimer() {
    const { data, error } = await supabase.from('focus_gestes').delete().eq('id', g.id).select('id')
    if (error || !data?.length) { setErreur(`Suppression impossible : ${error?.message ?? 'accès refusé'}`); return }
    onFait()
  }

  return (
    <>
      <Modal title={g.id ? 'Modifier le geste' : 'Nouveau geste'} onClose={onFermer}>
        <form onSubmit={enregistrer} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <Field label="Action"><input aria-label="Action" placeholder="Ex. : Arrêter" value={g.titre} onChange={e => changer({ titre: e.target.value })} required autoFocus style={champ} /></Field>
          <Field label="Ce que le geste demande"><textarea aria-label="Ce que le geste demande" rows={2} value={g.sens} onChange={e => changer({ sens: e.target.value })} style={{ ...champ, lineHeight: 1.5, resize: 'vertical' }} /></Field>
          <Field label="Rubrique (existante ou nouvelle)">
            <input aria-label="Rubrique" list="gf-categories" value={g.categorie} onChange={e => changer({ categorie: e.target.value })} style={champ} />
            <datalist id="gf-categories">{categories.map(c => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field label="Le geste, selon le langage">
            <datalist id="gf-sources">{sources.map(s => <option key={s} value={s} />)}</datalist>
            <div style={{ display: 'grid', gap: '0.8rem' }}>
              {g.variantes.map((v, i) => (
                <div key={i} style={{ display: 'grid', gap: '0.45rem', padding: '0.75rem', borderRadius: '0.75rem', background: 'rgba(255,255,255,0.04)', borderLeft: `3px solid ${couleur(v.source)}` }}>
                  <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                    <input aria-label={`Langage ${i + 1}`} list="gf-sources" placeholder="Langage" value={v.source} onChange={e => changerVariante(i, { source: e.target.value })} style={champ} />
                    <IconButton icon="delete" title={`Retirer la variante ${v.source || i + 1}`} onClick={() => changer({ variantes: g.variantes.filter((_, k) => k !== i) })} />
                  </div>
                  <textarea aria-label={`Description du geste ${i + 1}`} rows={2} placeholder="Description du geste" value={v.geste} onChange={e => changerVariante(i, { geste: e.target.value })} style={{ ...champ, lineHeight: 1.5, resize: 'vertical' }} />
                  <input aria-label={`Lien vidéo ou photo ${i + 1}`} type="url" pattern="https?://.+" placeholder="Lien vidéo ou photo (facultatif)" value={v.lien} onChange={e => changerVariante(i, { lien: e.target.value })} style={champ} />
                </div>
              ))}
              <button type="button" onClick={() => changer({ variantes: [...g.variantes, { source: g.variantes.some(v => v.source === NOTRE) ? '' : NOTRE, geste: '', lien: '' }] })} style={{ ...btnGhost, justifyContent: 'center' }}>
                <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 18 }}>add</span>Ajouter une variante
              </button>
            </div>
          </Field>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.92rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={g.publiee} onChange={e => changer({ publiee: e.target.checked })} style={{ width: 19, height: 19, accentColor: '#cf3594' }} />
            Prêt pour les élèves (quand l’outil leur sera ouvert)
          </label>
          {erreur && <div role="alert" style={{ color: '#fca5a5', fontSize: '0.88rem' }}>{erreur}</div>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            <button type="submit" disabled={occupe || !g.titre.trim()} style={{ ...btnAccent, opacity: occupe || !g.titre.trim() ? 0.5 : 1 }}>{occupe ? 'Enregistrement…' : 'Enregistrer'}</button>
            <button type="button" onClick={onFermer} style={btnGhost}>Annuler</button>
            {g.id && <button type="button" onClick={() => setASupprimer(true)} style={{ ...btnDanger, marginLeft: 'auto' }}>Supprimer</button>}
          </div>
        </form>
      </Modal>
      {aSupprimer && <ConfirmDialog request={{ title: 'Supprimer ce geste ?', message: `« ${geste.titre} » et ses variantes seront définitivement supprimés.`, onConfirm: supprimer }} onClose={() => setASupprimer(false)} />}
    </>
  )
}

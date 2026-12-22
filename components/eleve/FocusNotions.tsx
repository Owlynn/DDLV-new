'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase-client'
import { card } from '@/components/eleve/ui'
import { ConfirmDialog, Field, FilterPill, IconButton, Modal, btnAccent, btnDanger, btnGhost, input, normaliser } from '@/components/ManagerUI'

// Notions abordées en Formation Focus, une carte par notion (table focus_notions, SQL dans supabase/migrations/20261222_focus_notions.sql).
// Espace élève (/eleve/formation-focus/notions, lecture) et /admin → Formation Focus → Notions (ajout, modification, brouillons).

interface NotionFocus { id: string; titre: string; contenu: string; details: string; categorie: string; seances: string[]; publiee: boolean; ordre: number }
interface SeanceLite { id: string; date: string; theme: string; publiee: boolean }

const COLONNES = 'id, titre, contenu, details, categorie, seances, publiee, ordre'
const COULEURS = ['#4db8c8', '#c46bb5', '#f0a830', '#e8789c', '#8b9cf5', '#7fcf8a']
const VIDE: NotionFocus = { id: '', titre: '', contenu: '', details: '', categorie: '', seances: [], publiee: true, ordre: 0 }
const doux = 'rgba(255,255,255,0.62)'

export default function FocusNotions({ admin = false }: { admin?: boolean }) {
  const [notions, setNotions] = useState<NotionFocus[]>([])
  const [seances, setSeances] = useState<SeanceLite[]>([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [recherche, setRecherche] = useState('')
  const [categorie, setCategorie] = useState('')
  const [edition, setEdition] = useState<NotionFocus | null>(null)
  const [ouverte, setOuverte] = useState<NotionFocus | null>(null)

  async function charger() {
    // La RLS ne donne aux élèves que ce qui est publié ; un admin dans l'espace élève voit la même chose qu'eux
    let n = supabase.from('focus_notions').select(COLONNES).order('ordre').order('created_at')
    let s = supabase.from('focus_seances').select('id, date, theme, publiee').order('ordre').order('created_at')
    if (!admin) { n = n.eq('publiee', true); s = s.eq('publiee', true) }
    const [rn, rs] = await Promise.all([n, s])
    const err = rn.error ?? rs.error
    setErreur(err ? `Chargement impossible : ${err.message}` : '')
    setNotions((rn.data ?? []) as NotionFocus[])
    setSeances((rs.data ?? []) as SeanceLite[])
    setChargement(false)
  }
  useEffect(() => { charger() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const categories = useMemo(() => [...new Set(notions.map(n => n.categorie.trim() || 'Autres'))], [notions])
  const couleur = (c: string) => COULEURS[categories.indexOf(c) % COULEURS.length] ?? COULEURS[0]
  const q = normaliser(recherche)
  const visibles = notions.filter(n => (!categorie || (n.categorie.trim() || 'Autres') === categorie) && (!q || normaliser(`${n.titre} ${n.contenu} ${n.details}`).includes(q)))

  return (
    <div style={{ maxWidth: 1200 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginBottom: '0.3rem' }}>Notions</h2>
          <div style={{ color: doux, fontSize: '0.9rem' }}>{admin ? 'Les cartes que voient les élèves Focus. Un brouillon n’est visible que par vous.' : 'Tout ce qu’on a abordé en séance, à relire quand on veut.'}</div>
        </div>
        {admin && (
          <button type="button" style={btnAccent} onClick={() => setEdition({ ...VIDE, categorie: categorie === 'Autres' ? '' : categorie, ordre: Math.max(0, ...notions.map(n => n.ordre)) + 1 })}>
            <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 19 }}>add</span>
            Ajouter une notion
          </button>
        )}
      </div>

      {erreur && <div role="alert" style={{ color: '#fca5a5', fontSize: '0.88rem', marginBottom: '1rem' }}>{erreur}</div>}

      {chargement ? <div style={{ color: doux }}>Chargement…</div> : notions.length === 0 ? (
        !erreur && <div style={{ color: doux }}>Aucune notion pour l’instant.</div>
      ) : (
        <>
          <div role="search" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center', marginBottom: '1.75rem' }}>
            <input type="search" value={recherche} onChange={e => setRecherche(e.target.value)} placeholder="Rechercher une notion…" aria-label="Rechercher une notion" style={{ ...input, flex: '1 1 220px', maxWidth: 300, fontSize: '1rem' }} />
            <FilterPill active={!categorie} color="#ffffff" onClick={() => setCategorie('')}>Toutes</FilterPill>
            {categories.map(c => <FilterPill key={c} active={categorie === c} color={couleur(c)} onClick={() => setCategorie(categorie === c ? '' : c)}>{c}</FilterPill>)}
          </div>

          {visibles.length === 0 && <div style={{ color: doux }}>Aucune notion ne correspond.</div>}
          {categories.map(c => {
            const liste = visibles.filter(n => (n.categorie.trim() || 'Autres') === c)
            return liste.length > 0 && (
              <section key={c} aria-label={c} style={{ marginBottom: '2rem' }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: couleur(c), marginBottom: '0.8rem' }}>{c}</h3>
                <ul style={{ listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '1rem' }}>
                  {liste.map(n => {
                    const vues = seances.filter(s => n.seances.includes(s.id))
                    return (
                      <li key={n.id} style={{ ...card, position: 'relative', padding: '1.1rem 1.2rem', borderTop: `3px solid ${couleur(c)}`, display: 'flex', flexDirection: 'column', gap: '0.55rem', opacity: n.publiee ? 1 : 0.8 }}>
                        {/* Toute la carte ouvre le détail ; le bouton Modifier et les liens passent au-dessus */}
                        <button type="button" onClick={() => setOuverte(n)} aria-label={`En savoir plus : ${n.titre}`} style={{ position: 'absolute', inset: 0, border: 'none', background: 'transparent', cursor: 'pointer', borderRadius: 'inherit' }} />
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                          <h4 style={{ flex: 1, minWidth: 0, fontSize: '1.05rem', fontWeight: 600, color: '#fff', lineHeight: 1.3 }}>{n.titre}</h4>
                          {admin && <span style={{ position: 'relative' }}><IconButton icon="edit" title={`Modifier « ${n.titre} »`} onClick={() => setEdition(n)} /></span>}
                        </div>
                        {!n.publiee && <span style={{ alignSelf: 'flex-start', padding: '0.15rem 0.6rem', borderRadius: 999, fontSize: '0.72rem', color: '#f0a830', border: '1px solid rgba(240,168,48,0.5)' }}>Brouillon</span>}
                        {n.contenu.trim() && <div style={{ fontSize: '0.92rem', lineHeight: 1.6, color: 'rgba(255,255,255,0.84)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{n.contenu}</div>}
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.3rem 1rem', marginTop: 'auto', paddingTop: '0.3rem' }}>
                          <Seances seances={vues} admin={admin} />
                          {n.details.trim() && <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.82rem', fontWeight: 600, color: couleur(c) }}>En savoir plus<span className="material-symbols-outlined" style={{ fontSize: 17 }}>arrow_forward</span></span>}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </>
      )}

      {ouverte && (
        <Modal title={ouverte.titre} subtitle={ouverte.categorie} onClose={() => setOuverte(null)}>
          {ouverte.contenu.trim() && <div style={{ fontSize: '1rem', lineHeight: 1.65, color: '#fff', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{ouverte.contenu}</div>}
          <TexteNotion texte={ouverte.details} />
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginTop: '1.5rem' }}>
            <Seances seances={seances.filter(s => ouverte.seances.includes(s.id))} admin={admin} />
            {admin && <button type="button" style={btnGhost} onClick={() => { setEdition(ouverte); setOuverte(null) }}>Modifier</button>}
          </div>
        </Modal>
      )}

      {edition && <FormulaireNotion notion={edition} seances={seances} categories={categories.filter(c => c !== 'Autres')} onFermer={() => setEdition(null)} onFait={() => { setEdition(null); charger() }} />}
    </div>
  )
}

function Seances({ seances, admin }: { seances: SeanceLite[]; admin: boolean }) {
  if (!seances.length) return <span />
  return (
    <div style={{ position: 'relative', fontSize: '0.8rem', color: doux, pointerEvents: 'none' }}>
      Abordée le {seances.map((s, i) => (
        <span key={s.id}>{i > 0 && ', '}{admin ? s.date : <Link href={`/eleve/formation-focus/seances?seance=${s.id}`} title={s.theme} style={{ color: '#fff', textDecoration: 'underline', textUnderlineOffset: 3, pointerEvents: 'auto' }}>{s.date}</Link>}</span>
      ))}
    </div>
  )
}

/** Texte détaillé : « ## Titre », « - liste », liens internes [texte](/eleve/…). Le reste s'affiche tel quel. */
function TexteNotion({ texte }: { texte: string }) {
  if (!texte.trim()) return null
  const liens = (t: string) => t.split(/(\[[^\]]+\]\(\/[^)\s]*\))/).map((x, i) => {
    const m = x.match(/^\[([^\]]+)\]\((\/[^)\s]*)\)$/)
    return m ? <Link key={i} href={m[2]} style={{ color: '#f07cc0', textDecoration: 'underline', textUnderlineOffset: 3 }}>{m[1]}</Link> : x
  })
  return (
    <div style={{ marginTop: '1.1rem', fontSize: '0.95rem', lineHeight: 1.6, color: 'rgba(255,255,255,0.86)', overflowWrap: 'anywhere' }}>
      {texte.trim().split('\n').map((l, i) => {
        if (l.startsWith('## ')) return <h4 key={i} style={{ fontSize: '1rem', fontWeight: 600, color: '#fff', margin: `${i ? '1.2rem' : 0} 0 0.35rem` }}>{l.slice(3)}</h4>
        if (l.startsWith('- ')) return <div key={i} style={{ display: 'flex', gap: '0.55rem', marginBottom: '0.25rem' }}><span aria-hidden="true" style={{ color: '#cf3594' }}>•</span><span style={{ minWidth: 0 }}>{liens(l.slice(2))}</span></div>
        return <div key={i} style={{ minHeight: l.trim() ? undefined : '0.6rem' }}>{liens(l)}</div>
      })}
    </div>
  )
}

function FormulaireNotion({ notion, seances, categories, onFermer, onFait }: {
  notion: NotionFocus; seances: SeanceLite[]; categories: string[]; onFermer: () => void; onFait: () => void
}) {
  const [n, setN] = useState(notion)
  const [occupe, setOccupe] = useState(false)
  const [erreur, setErreur] = useState('')
  const [aSupprimer, setASupprimer] = useState(false)
  const changer = (m: Partial<NotionFocus>) => setN(x => ({ ...x, ...m }))
  const champ: React.CSSProperties = { ...input, width: '100%', fontSize: '1rem' }

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault()
    if (!n.titre.trim() || occupe) return
    setOccupe(true); setErreur('')
    const ligne = { titre: n.titre.trim(), contenu: n.contenu.trim(), details: n.details.trim(), categorie: n.categorie.trim(), seances: n.seances, publiee: n.publiee, ordre: n.ordre }
    const { data, error } = n.id
      ? await supabase.from('focus_notions').update(ligne).eq('id', n.id).select('id')
      : await supabase.from('focus_notions').insert(ligne).select('id')
    setOccupe(false)
    if (error || !data?.length) { setErreur(`Enregistrement impossible : ${error?.message ?? 'accès refusé'}`); return }
    onFait()
  }

  async function supprimer() {
    const { data, error } = await supabase.from('focus_notions').delete().eq('id', n.id).select('id')
    if (error || !data?.length) { setErreur(`Suppression impossible : ${error?.message ?? 'accès refusé'}`); return }
    onFait()
  }

  return (
    <>
      <Modal title={n.id ? 'Modifier la notion' : 'Nouvelle notion'} onClose={onFermer}>
        <form onSubmit={enregistrer} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <Field label="Titre"><input aria-label="Titre" value={n.titre} onChange={e => changer({ titre: e.target.value })} autoFocus required style={champ} /></Field>
          <Field label="Rubrique (existante ou nouvelle)">
            <input aria-label="Rubrique" list="fn-categories" value={n.categorie} onChange={e => changer({ categorie: e.target.value })} style={champ} />
            <datalist id="fn-categories">{categories.map(c => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field label="Résumé (sur la carte)"><textarea aria-label="Résumé" rows={4} value={n.contenu} onChange={e => changer({ contenu: e.target.value })} style={{ ...champ, lineHeight: 1.5, resize: 'vertical' }} /></Field>
          <Field label="En savoir plus (quand on ouvre la carte)">
            <textarea aria-label="En savoir plus" rows={10} value={n.details} onChange={e => changer({ details: e.target.value })} style={{ ...champ, lineHeight: 1.5, resize: 'vertical' }} />
            <span style={{ fontSize: '0.8rem', color: doux }}>« ## » en début de ligne pour un titre, « - » pour une liste.</span>
          </Field>
          <Field label="Abordée dans les séances">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {seances.map(s => {
                const oui = n.seances.includes(s.id)
                return (
                  <button key={s.id} type="button" aria-pressed={oui} title={s.theme} onClick={() => changer({ seances: oui ? n.seances.filter(x => x !== s.id) : [...n.seances, s.id] })}
                    style={{ minHeight: 36, padding: '0.3rem 0.8rem', borderRadius: 999, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.82rem', color: '#fff', border: `1px solid ${oui ? 'rgba(207,53,148,0.7)' : 'rgba(255,255,255,0.18)'}`, background: oui ? 'rgba(207,53,148,0.25)' : 'transparent' }}>
                    {s.date}{s.theme.trim() ? ` · ${s.theme.trim()}` : ''}
                  </button>
                )
              })}
            </div>
          </Field>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.92rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={n.publiee} onChange={e => changer({ publiee: e.target.checked })} style={{ width: 19, height: 19, accentColor: '#cf3594' }} />
            Visible par les élèves
          </label>
          {erreur && <div role="alert" style={{ color: '#fca5a5', fontSize: '0.88rem' }}>{erreur}</div>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            <button type="submit" disabled={occupe || !n.titre.trim()} style={{ ...btnAccent, opacity: occupe || !n.titre.trim() ? 0.5 : 1 }}>{occupe ? 'Enregistrement…' : 'Enregistrer'}</button>
            <button type="button" onClick={onFermer} style={btnGhost}>Annuler</button>
            {n.id && <button type="button" onClick={() => setASupprimer(true)} style={{ ...btnDanger, marginLeft: 'auto' }}>Supprimer</button>}
          </div>
        </form>
      </Modal>
      {aSupprimer && <ConfirmDialog request={{ title: 'Supprimer cette notion ?', message: `« ${notion.titre} » sera définitivement supprimée.`, onConfirm: supprimer }} onClose={() => setASupprimer(false)} />}
    </>
  )
}

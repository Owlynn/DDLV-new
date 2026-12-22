'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase-client'
import { card } from '@/components/eleve/ui'
import { ConfirmDialog, Field, IconButton, Modal, btnAccent, btnDanger, btnGhost, input } from '@/components/ManagerUI'

// Outils → Ressources : applis et sites utiles, par rubrique (table focus_ressources). Dans /admin (`admin`) : ajout et modification.

interface Ressource { id: string; titre: string; description: string; categorie: string; lien_ios: string; lien_android: string; lien_web: string; ordre: number }
const VIDE: Ressource = { id: '', titre: '', description: '', categorie: '', lien_ios: '', lien_android: '', lien_web: '', ordre: 0 }
const LIENS: { cle: 'lien_ios' | 'lien_android' | 'lien_web'; label: string; champ: string; icone: string }[] = [
  { cle: 'lien_ios', label: 'iPhone', champ: 'Lien iPhone (App Store)', icone: 'phone_iphone' },
  { cle: 'lien_android', label: 'Android', champ: 'Lien Android (Google Play)', icone: 'phone_android' },
  { cle: 'lien_web', label: 'Ouvrir le site', champ: 'Lien du site', icone: 'open_in_new' },
]
const doux = 'rgba(255,255,255,0.64)'

export default function RessourcesFocus({ admin = false }: { admin?: boolean }) {
  const [ressources, setRessources] = useState<Ressource[]>([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [edition, setEdition] = useState<Ressource | null>(null)

  async function charger() {
    const { data, error } = await supabase.from('focus_ressources').select('id, titre, description, categorie, lien_ios, lien_android, lien_web, ordre').order('ordre').order('created_at')
    setErreur(error ? `Chargement impossible : ${error.message}` : '')
    setRessources((data ?? []) as Ressource[])
    setChargement(false)
  }
  useEffect(() => { charger() }, [])

  const rubrique = (r: Ressource) => r.categorie.trim() || 'Autres'
  const categories = [...new Set(ressources.map(rubrique))]

  return (
    <div style={{ color: '#fff', maxWidth: 1100 }}>
      {admin && (
        <button type="button" style={{ ...btnAccent, marginBottom: '1.5rem' }} onClick={() => setEdition({ ...VIDE, ordre: Math.max(0, ...ressources.map(r => r.ordre)) + 1 })}>
          <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 19 }}>add</span>Ajouter une ressource
        </button>
      )}
      {erreur && <div role="alert" style={{ color: '#fca5a5', fontSize: '0.88rem', marginBottom: '1rem' }}>{erreur}</div>}
      {chargement ? <div style={{ color: doux }}>Chargement…</div> : !ressources.length && !erreur ? <div style={{ color: doux }}>Aucune ressource pour l’instant.</div> : categories.map(c => (
        <section key={c} aria-label={c} style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#e79bd0', marginBottom: '0.8rem' }}>{c}</h3>
          <ul style={{ listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '1rem' }}>
            {ressources.filter(r => rubrique(r) === c).map(r => (
              <li key={r.id} style={{ ...card, padding: '1.1rem 1.2rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <h4 style={{ flex: 1, minWidth: 0, fontSize: '1.08rem', fontWeight: 600, lineHeight: 1.3 }}>{r.titre}</h4>
                  {admin && <IconButton icon="edit" title={`Modifier « ${r.titre} »`} onClick={() => setEdition(r)} />}
                </div>
                {r.description.trim() && <div style={{ fontSize: '0.92rem', lineHeight: 1.55, color: 'rgba(255,255,255,0.84)', whiteSpace: 'pre-wrap' }}>{r.description}</div>}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: 'auto', paddingTop: '0.4rem' }}>
                  {LIENS.filter(l => r[l.cle]).map(l => (
                    <a key={l.cle} href={r[l.cle]} target="_blank" rel="noopener noreferrer" aria-label={`${r.titre} : ${l.label}`} style={{ ...btnGhost, minHeight: 42, padding: '0.45rem 1rem', color: '#fff', textDecoration: 'none' }}>
                      <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 18 }}>{l.icone}</span>{l.label}
                    </a>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {edition && <Formulaire ressource={edition} categories={categories.filter(c => c !== 'Autres')} onFermer={() => setEdition(null)} onFait={() => { setEdition(null); charger() }} />}
    </div>
  )
}

function Formulaire({ ressource, categories, onFermer, onFait }: { ressource: Ressource; categories: string[]; onFermer: () => void; onFait: () => void }) {
  const [r, setR] = useState(ressource)
  const [occupe, setOccupe] = useState(false)
  const [erreur, setErreur] = useState('')
  const [aSupprimer, setASupprimer] = useState(false)
  const changer = (m: Partial<Ressource>) => setR(x => ({ ...x, ...m }))
  const champ: React.CSSProperties = { ...input, width: '100%', fontSize: '1rem' }

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault()
    if (!r.titre.trim() || occupe) return
    setOccupe(true); setErreur('')
    const ligne = { titre: r.titre.trim(), description: r.description.trim(), categorie: r.categorie.trim(), lien_ios: r.lien_ios.trim(), lien_android: r.lien_android.trim(), lien_web: r.lien_web.trim(), ordre: r.ordre }
    const { data, error } = r.id
      ? await supabase.from('focus_ressources').update(ligne).eq('id', r.id).select('id')
      : await supabase.from('focus_ressources').insert(ligne).select('id')
    setOccupe(false)
    if (error || !data?.length) { setErreur(`Enregistrement impossible : ${error?.message ?? 'accès refusé'}`); return }
    onFait()
  }
  async function supprimer() {
    const { data, error } = await supabase.from('focus_ressources').delete().eq('id', r.id).select('id')
    if (error || !data?.length) { setErreur(`Suppression impossible : ${error?.message ?? 'accès refusé'}`); return }
    onFait()
  }

  return (
    <>
      <Modal title={r.id ? 'Modifier la ressource' : 'Nouvelle ressource'} onClose={onFermer}>
        <form onSubmit={enregistrer} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <Field label="Nom"><input aria-label="Nom" value={r.titre} onChange={e => changer({ titre: e.target.value })} required autoFocus style={champ} /></Field>
          <Field label="Rubrique (existante ou nouvelle)">
            <input aria-label="Rubrique" list="rf-categories" value={r.categorie} onChange={e => changer({ categorie: e.target.value })} style={champ} />
            <datalist id="rf-categories">{categories.map(c => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field label="À quoi ça sert"><textarea aria-label="À quoi ça sert" rows={4} value={r.description} onChange={e => changer({ description: e.target.value })} style={{ ...champ, lineHeight: 1.5, resize: 'vertical' }} /></Field>
          {LIENS.map(l => <Field key={l.cle} label={l.champ}><input aria-label={l.champ} type="url" pattern="https?://.+" placeholder="https://…" value={r[l.cle]} onChange={e => changer({ [l.cle]: e.target.value })} style={champ} /></Field>)}
          {erreur && <div role="alert" style={{ color: '#fca5a5', fontSize: '0.88rem' }}>{erreur}</div>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            <button type="submit" disabled={occupe || !r.titre.trim()} style={{ ...btnAccent, opacity: occupe || !r.titre.trim() ? 0.5 : 1 }}>{occupe ? 'Enregistrement…' : 'Enregistrer'}</button>
            <button type="button" onClick={onFermer} style={btnGhost}>Annuler</button>
            {r.id && <button type="button" onClick={() => setASupprimer(true)} style={{ ...btnDanger, marginLeft: 'auto' }}>Supprimer</button>}
          </div>
        </form>
      </Modal>
      {aSupprimer && <ConfirmDialog request={{ title: 'Supprimer cette ressource ?', message: `« ${ressource.titre} » ne sera plus proposée aux élèves.`, onConfirm: supprimer }} onClose={() => setASupprimer(false)} />}
    </>
  )
}

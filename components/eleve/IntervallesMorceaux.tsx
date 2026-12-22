'use client'

import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase-client'
import { card } from '@/components/eleve/ui'
import { IconButton, btnAccent, btnGhost, input } from '@/components/ManagerUI'
import type { MembreFocus } from '@/lib/co-suivi'
import { audio, getCtx, stopSilent, unlock, voiceTone } from '@/lib/cartes-harmonisation/audio'

// Bibliothèque d'intervalles : pour chaque intervalle, montant et descendant, des morceaux connus qui le contiennent.
// Les propositions de la formatrice (auteur_id null) et ceux que les élèves ajoutent (table intervalles_morceaux).
// Dans /admin (`admin`), un morceau ajouté est une proposition, et tout peut être retiré.

type Sens = 'montant' | 'descendant'
interface Morceau { id: string; demi_tons: number; sens: Sens; titre: string; artiste: string; passage: string; auteur_id: string | null }

const INTERVALLES = ['Seconde mineure', 'Seconde majeure', 'Tierce mineure', 'Tierce majeure', 'Quarte juste', 'Triton', 'Quinte juste', 'Sixte mineure', 'Sixte majeure', 'Septième mineure', 'Septième majeure', 'Octave']
const COLONNES = 'id, demi_tons, sens, titre, artiste, passage, auteur_id'
const doux = 'rgba(255,255,255,0.64)'

export default function IntervallesMorceaux({ admin = false }: { admin?: boolean }) {
  const [morceaux, setMorceaux] = useState<Morceau[]>([])
  const [membres, setMembres] = useState<Map<string, MembreFocus>>(new Map())
  const [moi, setMoi] = useState<string | null>(null)
  const [sens, setSens] = useState<Sens>('montant')
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [ajout, setAjout] = useState<number | null>(null) // intervalle dont le formulaire est ouvert
  const [joue, setJoue] = useState<number | null>(null)
  const lecture = useRef<{ fin: ReturnType<typeof setTimeout>; sortie: GainNode } | null>(null)
  const essai = useRef(0)

  useEffect(() => {
    async function charger() {
      const [m, n, s] = await Promise.all([
        supabase.from('intervalles_morceaux').select(COLONNES).order('created_at').order('titre'),
        supabase.rpc('focus_noms'),
        supabase.auth.getSession(),
      ])
      if (m.error) setErreur(`Chargement impossible : ${m.error.message}`)
      setMorceaux((m.data ?? []) as Morceau[])
      setMembres(new Map(((n.data ?? []) as MembreFocus[]).map(x => [x.user_id, x])))
      setMoi(s.data.session?.user.id ?? null)
      setChargement(false)
    }
    charger()
    return arreter
  }, [])

  function arreter() {
    essai.current++
    const l = lecture.current
    lecture.current = null
    setJoue(null)
    if (!l) return
    clearTimeout(l.fin)
    const t = l.sortie.context.currentTime
    l.sortie.gain.setValueAtTime(l.sortie.gain.value, t)
    l.sortie.gain.linearRampToValueAtTime(0, t + 0.06)
    stopSilent()
  }

  /** Les deux notes l'une après l'autre, deux fois. */
  async function ecouter(demiTons: number) {
    arreter()
    const mien = essai.current
    unlock()
    const ctx = getCtx() as AudioContext | null
    if (!ctx) return
    await Promise.race([ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 800))])
    if (mien !== essai.current) return
    const sortie = ctx.createGain()
    sortie.gain.value = 0.6
    sortie.connect(audio.master as unknown as AudioNode)
    const [a, b] = sens === 'montant' ? [60, 60 + demiTons] : [72, 72 - demiTons]
    const t = ctx.currentTime + 0.08
    ;[a, b, a, b].forEach((n, i) => voiceTone(sortie, t + i * 0.65 + (i > 1 ? 0.35 : 0), n, 0.62, 'piano'))
    setJoue(demiTons)
    lecture.current = { sortie, fin: setTimeout(arreter, 3300) }
  }

  async function retirer(m: Morceau) {
    const { data, error } = await supabase.from('intervalles_morceaux').delete().eq('id', m.id).select('id')
    if (error || !data?.length) { setErreur(`Suppression impossible : ${error?.message ?? 'accès refusé'}`); return }
    setMorceaux(l => l.filter(x => x.id !== m.id))
  }

  const onglet = (s: Sens, icone: string, label: string) => (
    <button type="button" aria-pressed={sens === s} onClick={() => { arreter(); setSens(s); setAjout(null) }}
      style={{ ...btnGhost, minHeight: 44, color: '#fff', background: sens === s ? 'rgba(207,53,148,0.2)' : 'rgba(255,255,255,0.04)', borderColor: sens === s ? 'rgba(207,53,148,0.65)' : 'rgba(255,255,255,0.15)' }}>
      <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 19 }}>{icone}</span>{label}
    </button>
  )

  return (
    <div style={{ color: '#fff' }}>
      <div role="group" aria-label="Sens de l'intervalle" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem' }}>
        {onglet('montant', 'trending_up', 'Intervalles montants')}
        {onglet('descendant', 'trending_down', 'Intervalles descendants')}
      </div>
      {erreur && <div role="alert" style={{ color: '#fca5a5', fontSize: '0.88rem', marginBottom: '1rem' }}>{erreur}</div>}
      {chargement ? <div style={{ color: doux }}>Chargement…</div> : (
        <ul style={{ listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: '1rem', alignItems: 'start' }}>
          {INTERVALLES.map((nom, i) => {
            const n = i + 1
            const liste = morceaux.filter(m => m.demi_tons === n && m.sens === sens).sort((a, b) => +!!a.auteur_id - +!!b.auteur_id)
            return (
              <li key={n} style={{ ...card, padding: '1.1rem 1.2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '0.8rem' }}>
                  <button type="button" onClick={() => (joue === n ? arreter() : ecouter(n))} aria-label={`${joue === n ? 'Arrêter' : 'Écouter'} : ${nom} ${sens === 'montant' ? 'montante' : 'descendante'}`}
                    style={{ flexShrink: 0, width: 44, height: 44, borderRadius: '50%', border: 'none', cursor: 'pointer', color: '#fff', background: 'linear-gradient(135deg, #5b2ab5, #cf3594)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 24 }}>{joue === n ? 'stop' : 'play_arrow'}</span>
                  </button>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 600, lineHeight: 1.25 }}>{nom}</h3>
                    <div style={{ fontSize: '0.82rem', color: doux }}>{n} demi-ton{n > 1 ? 's' : ''}</div>
                  </div>
                </div>
                <ul style={{ listStyle: 'none', display: 'grid', gap: '0.65rem' }}>
                  {liste.map(m => (
                    <li key={m.id} style={{ display: 'flex', gap: '0.4rem', alignItems: 'flex-start', paddingTop: '0.65rem', borderTop: '1px solid rgba(255,255,255,0.09)' }}>
                      <div style={{ flex: 1, minWidth: 0, fontSize: '0.92rem', lineHeight: 1.4, overflowWrap: 'anywhere' }}>
                        <span style={{ fontWeight: 600 }}>{m.titre}</span>{m.artiste && <span style={{ color: doux }}> · {m.artiste}</span>}
                        {m.passage && <div style={{ fontSize: '0.84rem', color: 'rgba(255,255,255,0.8)' }}>{m.passage}</div>}
                        {m.auteur_id && <div style={{ fontSize: '0.78rem', color: '#e79bd0' }}>{m.auteur_id === moi ? 'Mon morceau' : `Ajouté par ${membres.get(m.auteur_id)?.nom ?? 'un.e élève'}`}</div>}
                      </div>
                      <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${m.titre} ${m.artiste}`.trim())}`} target="_blank" rel="noopener noreferrer" title="Chercher sur YouTube" aria-label={`Chercher « ${m.titre} » sur YouTube`}
                        style={{ display: 'inline-flex', padding: '0.3rem', color: 'rgba(255,255,255,0.7)' }}>
                        <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 20 }}>smart_display</span>
                      </a>
                      {(admin || (m.auteur_id && m.auteur_id === moi)) && <IconButton icon="delete" title={`Retirer « ${m.titre} »`} onClick={() => retirer(m)} />}
                    </li>
                  ))}
                </ul>
                {ajout === n ? (
                  <FormulaireMorceau demiTons={n} sens={sens} auteur={admin ? null : moi} onAnnuler={() => setAjout(null)} onAjoute={m => { setMorceaux(l => [...l, m]); setAjout(null) }} />
                ) : (
                  <button type="button" onClick={() => setAjout(n)} style={{ ...btnGhost, width: '100%', justifyContent: 'center', minHeight: 42, marginTop: '0.9rem' }}>
                    <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 18 }}>add</span>{admin ? 'Proposer un morceau' : 'Ajouter mon morceau'}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function FormulaireMorceau({ demiTons, sens, auteur, onAnnuler, onAjoute }: {
  demiTons: number; sens: Sens; auteur: string | null; onAnnuler: () => void; onAjoute: (m: Morceau) => void
}) {
  const [titre, setTitre] = useState('')
  const [artiste, setArtiste] = useState('')
  const [passage, setPassage] = useState('')
  const [occupe, setOccupe] = useState(false)
  const [erreur, setErreur] = useState('')
  const champ: React.CSSProperties = { ...input, width: '100%', fontSize: '1rem' }

  async function ajouter(e: React.FormEvent) {
    e.preventDefault()
    if (!titre.trim() || occupe) return
    setOccupe(true); setErreur('')
    const { data, error } = await supabase.from('intervalles_morceaux')
      .insert({ demi_tons: demiTons, sens, titre: titre.trim(), artiste: artiste.trim(), passage: passage.trim(), auteur_id: auteur }).select(COLONNES).single()
    setOccupe(false)
    if (error || !data) { setErreur(`Ajout impossible : ${error?.message ?? 'erreur inconnue'}`); return }
    onAjoute(data as Morceau)
  }

  return (
    <form onSubmit={ajouter} style={{ display: 'grid', gap: '0.55rem', marginTop: '0.9rem', paddingTop: '0.9rem', borderTop: '1px solid rgba(255,255,255,0.12)' }}>
      <input aria-label="Titre du morceau" placeholder="Titre du morceau" value={titre} maxLength={200} onChange={e => setTitre(e.target.value)} required autoFocus style={champ} />
      <input aria-label="Artiste (facultatif)" placeholder="Artiste (facultatif)" value={artiste} maxLength={200} onChange={e => setArtiste(e.target.value)} style={champ} />
      <input aria-label="À quel moment (facultatif)" placeholder="À quel moment ? Ex. : début du refrain" value={passage} maxLength={300} onChange={e => setPassage(e.target.value)} style={champ} />
      {erreur && <div role="alert" style={{ color: '#fca5a5', fontSize: '0.85rem' }}>{erreur}</div>}
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit" disabled={occupe || !titre.trim()} style={{ ...btnAccent, opacity: occupe || !titre.trim() ? 0.5 : 1 }}>{occupe ? 'Ajout…' : 'Ajouter'}</button>
        <button type="button" onClick={onAnnuler} style={btnGhost}>Annuler</button>
      </div>
    </form>
  )
}

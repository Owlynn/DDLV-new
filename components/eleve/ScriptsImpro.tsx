'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '@/lib/supabase-client'
import { ConfirmDialog } from '@/components/ManagerUI'
import { chargerCoSuivi, dateCourte, lienLecture, titreDevoir, type DonneesCoSuivi } from '@/lib/co-suivi'
import {
  DUREE_BREAK, SCRIPT_COLUMNS, TYPES_BLOC, blocsEnCours, dureeScript, formatTemps, lignesFrise, lireTemps, trierBlocs, typeBloc,
  type Bloc, type ScriptImpro, type TypeBloc,
} from '@/lib/scripts-impro'
import './ScriptsImpro.css'

// Scripter une impro : on l'écoute et on note ce qui entre, à quel moment et jusqu'à quand. La frise montre la structure.
// Deux onglets : mes frises (saisie) et celles des autres (lecture). Chacun ne modifie que les siennes (RLS de impro_scripts).

const Icone = ({ nom }: { nom: string }) => <span className="material-symbols-outlined" aria-hidden="true">{nom}</span>

export default function ScriptsImpro() {
  const [donnees, setDonnees] = useState<DonneesCoSuivi | null>(null)
  const [scripts, setScripts] = useState<ScriptImpro[]>([])
  const [moi, setMoi] = useState<string | null>(null)
  const [ouvert, setOuvert] = useState<string | null>(null)
  const [creation, setCreation] = useState<string | null>(null) // null : fermé ; sinon l'enregistrement présélectionné ('' : aucun)
  const [onglet, setOnglet] = useState<'miennes' | 'autres'>('miennes')
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    async function charger() {
      try {
        const [d, u, s] = await Promise.all([
          chargerCoSuivi(),
          supabase.auth.getSession(),
          supabase.from('impro_scripts').select(SCRIPT_COLUMNS).order('updated_at', { ascending: false }),
        ])
        if (s.error) throw new Error(s.error.message)
        const id = u.data.session?.user.id ?? null
        const liste = (s.data ?? []) as ScriptImpro[]
        setDonnees(d); setMoi(id); setScripts(liste)
        // Lien « Scripter » du Co-suivi : mon script de cette impro s'il existe, sinon un nouveau
        const voulu = new URLSearchParams(window.location.search).get('enregistrement')
        if (voulu && d.enregistrements.some(e => e.id === voulu)) {
          const mien = liste.find(x => x.auteur_id === id && x.enregistrement_id === voulu)
          if (mien) setOuvert(mien.id)
          else setCreation(voulu)
        }
      } catch (e) {
        setErreur(`Chargement impossible : ${e instanceof Error ? e.message : 'erreur inconnue'}`)
      }
    }
    charger()
  }, [])

  const nom = (id: string) => donnees?.membres.get(id)?.nom ?? 'Élève'
  const script = scripts.find(s => s.id === ouvert)

  if (!donnees) return <div className="scripts">{erreur ? <p role="alert" className="sc-erreur">{erreur}</p> : <p className="sc-doux">Chargement…</p>}</div>

  if (script) return (
    <div className="scripts">
      <FicheScript
        key={script.id}
        initial={script}
        auteur={nom(script.auteur_id)}
        modifiable={script.auteur_id === moi}
        impro={libelleImpro(script.enregistrement_id, donnees)}
        onRetour={() => setOuvert(null)}
        onChange={s => setScripts(l => l.map(x => (x.id === s.id ? s : x)))}
        onSupprime={() => { setOuvert(null); setScripts(l => l.filter(x => x.id !== script.id)) }}
      />
    </div>
  )

  const miens = scripts.filter(s => s.auteur_id === moi)
  const autres = scripts.filter(s => s.auteur_id !== moi)
  const carte = (s: ScriptImpro) => (
    <li key={s.id}>
      <button type="button" className="sc-carte" onClick={() => setOuvert(s.id)}>
        <strong>{s.titre || 'Sans titre'}</strong>
        <span className="sc-doux">{s.blocs.length} élément{s.blocs.length > 1 ? 's' : ''}{s.duree ? ` · ${formatTemps(s.duree)}` : ''}</span>
        {s.blocs.length > 0 && <MiniFrise script={s} />}
      </button>
    </li>
  )

  const parPersonne = [...new Set(autres.map(s => s.auteur_id))]
    .map(id => ({ id, nom: nom(id), frises: autres.filter(s => s.auteur_id === id) }))
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))

  return (
    <div className="scripts">
      <div className="sc-onglets" role="group" aria-label="Frises à afficher">
        <button type="button" aria-pressed={onglet === 'miennes'} onClick={() => setOnglet('miennes')}>Mes frises{miens.length ? ` (${miens.length})` : ''}</button>
        <button type="button" aria-pressed={onglet === 'autres'} onClick={() => setOnglet('autres')}>Voir les frises des autres{autres.length ? ` (${autres.length})` : ''}</button>
      </div>

      {onglet === 'miennes' ? (
        <>
          {creation === null ? (
            <button type="button" className="sc-principal" onClick={() => setCreation('')}><Icone nom="add" />Nouvelle frise</button>
          ) : (
            <NouveauScript
              donnees={donnees} moi={moi} preselection={creation} onAnnuler={() => setCreation(null)}
              onCree={s => { setScripts(l => [s, ...l]); setCreation(null); setOuvert(s.id) }}
            />
          )}
          <section aria-label="Mes frises">
            {miens.length ? <ul className="sc-grille">{miens.map(carte)}</ul> : <p className="sc-doux">Pas encore de frise. Choisis une impro et note ce qui s'y passe.</p>}
          </section>
        </>
      ) : parPersonne.length ? parPersonne.map(p => (
        <section key={p.id} aria-labelledby={`sc-p-${p.id}`}>
          <h3 id={`sc-p-${p.id}`}>{p.nom}</h3>
          <ul className="sc-grille">{p.frises.map(carte)}</ul>
        </section>
      )) : <p className="sc-doux">Personne d'autre n'a encore fait de frise.</p>}
    </div>
  )
}

function libelleImpro(id: string | null, d: DonneesCoSuivi) {
  const e = id ? d.enregistrements.find(x => x.id === id) : undefined
  if (!e) return null
  const devoir = d.devoirs.find(x => x.id === e.devoir_id)
  return `Impro de ${d.membres.get(e.user_id)?.nom ?? 'Élève'}${devoir ? `, devoir du ${dateCourte(devoir.date_limite)}` : ''}`
}

/* ── Création ── */

function NouveauScript({ donnees, moi, preselection, onAnnuler, onCree }: {
  donnees: DonneesCoSuivi; moi: string | null; preselection: string; onAnnuler: () => void; onCree: (s: ScriptImpro) => void
}) {
  const [choix, setChoix] = useState(preselection)
  const [titre, setTitre] = useState('')
  const [occupe, setOccupe] = useState(false)
  const [erreur, setErreur] = useState('')

  const groupes = useMemo(() => {
    const parPersonne = new Map<string, typeof donnees.enregistrements>()
    for (const e of donnees.enregistrements) parPersonne.set(e.user_id, [...(parPersonne.get(e.user_id) ?? []), e])
    return [...parPersonne].map(([id, liste]) => ({ id, nom: id === moi ? 'Mes impros' : donnees.membres.get(id)?.nom ?? 'Élève', liste }))
      .sort((a, b) => (b.id === moi ? 1 : 0) - (a.id === moi ? 1 : 0) || a.nom.localeCompare(b.nom, 'fr'))
  }, [donnees, moi])

  async function creer(e: React.FormEvent) {
    e.preventDefault()
    if (occupe || !moi) return
    setOccupe(true); setErreur('')
    const { data, error } = await supabase.from('impro_scripts')
      .insert({ auteur_id: moi, enregistrement_id: choix || null, titre: titre.trim() || libelleImpro(choix, donnees) || 'Mon impro' })
      .select(SCRIPT_COLUMNS).single()
    setOccupe(false)
    if (error || !data) { setErreur(`Création impossible : ${error?.message ?? 'erreur inconnue'}`); return }
    onCree(data as ScriptImpro)
  }

  return (
    <form className="sc-panneau sc-form" onSubmit={creer}>
      <label>Quelle impro ?
        <select value={choix} onChange={e => setChoix(e.target.value)}>
          <option value="">Une impro qui n'est pas dans le Co-suivi</option>
          {groupes.map(g => (
            <optgroup key={g.id} label={g.nom}>
              {g.liste.map(e => {
                const d = donnees.devoirs.find(x => x.id === e.devoir_id)
                return <option key={e.id} value={e.id}>{d ? `${dateCourte(d.date_limite)} · ${titreDevoir(d, donnees.exercices).slice(0, 40)} · ` : ''}{e.nom}</option>
              })}
            </optgroup>
          ))}
        </select>
      </label>
      <label>Titre (facultatif)
        <input value={titre} maxLength={200} onChange={e => setTitre(e.target.value)} />
      </label>
      <div className="sc-actions">
        <button type="submit" className="sc-principal" disabled={occupe}>{occupe ? 'Création…' : 'Commencer'}</button>
        <button type="button" className="sc-bouton" onClick={onAnnuler}>Annuler</button>
      </div>
      {erreur && <p role="alert" className="sc-erreur">{erreur}</p>}
    </form>
  )
}

/* ── Un script : lecture pour tous, modification par son auteur ── */

function FicheScript({ initial, auteur, modifiable, impro, onRetour, onChange, onSupprime }: {
  initial: ScriptImpro; auteur: string; modifiable: boolean; impro: string | null
  onRetour: () => void; onChange: (s: ScriptImpro) => void; onSupprime: () => void
}) {
  const [s, setS] = useState(initial)
  const [etat, setEtat] = useState<'ok' | 'attente' | 'erreur'>('ok')
  const [temps, setTemps] = useState(0)
  const [url, setUrl] = useState('')
  const [erreurAudio, setErreurAudio] = useState('')
  const [nouveau, setNouveau] = useState<string | null>(null) // bloc qu'on vient d'ajouter
  const [arret, setArret] = useState<number | null>(null) // moment de l'arrêt, pendant qu'on choisit ce qui s'arrête
  const [aSupprimer, setASupprimer] = useState(false)
  const lecteur = useRef<HTMLAudioElement>(null)
  const aEcrire = useRef<ScriptImpro | null>(null) // dernière version pas encore enregistrée
  const minuterie = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const file = useRef<Promise<void>>(Promise.resolve()) // une écriture à la fois, dans l'ordre

  function enregistrer() {
    clearTimeout(minuterie.current)
    file.current = file.current.then(async () => {
      const v = aEcrire.current
      if (!v) return
      aEcrire.current = null
      const { data, error } = await supabase.from('impro_scripts')
        .update({ titre: v.titre, duree: v.duree, blocs: v.blocs }).eq('id', v.id).select('id')
      if (error || !data?.length) { aEcrire.current ??= v; setEtat('erreur'); return }
      if (!aEcrire.current) setEtat('ok')
    })
    return file.current
  }
  function modifier(m: Partial<ScriptImpro>) {
    const v = { ...(aEcrire.current ?? s), ...m }
    aEcrire.current = v
    setS(v); onChange(v); setEtat('attente')
    clearTimeout(minuterie.current)
    minuterie.current = setTimeout(enregistrer, 700)
  }
  // En quittant la fiche, on enregistre ce qui reste ; en fermant l'onglet, le navigateur prévient
  useEffect(() => {
    const avertir = (e: BeforeUnloadEvent) => { if (aEcrire.current) { enregistrer(); e.preventDefault() } }
    window.addEventListener('beforeunload', avertir)
    return () => { window.removeEventListener('beforeunload', avertir); enregistrer() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const chargerAudio = () => {
    if (!s.enregistrement_id) return
    setErreurAudio(''); setUrl('')
    lienLecture(s.enregistrement_id).then(setUrl).catch(e => setErreurAudio(`Lecture impossible : ${e instanceof Error ? e.message : 'erreur'}`))
  }
  useEffect(chargerAudio, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Position de lecture fluide pendant l'écoute
  useEffect(() => {
    const a = lecteur.current
    if (!a) return
    const suivre = () => setTemps(a.currentTime)
    a.addEventListener('timeupdate', suivre)
    a.addEventListener('seeking', suivre)
    return () => { a.removeEventListener('timeupdate', suivre); a.removeEventListener('seeking', suivre) }
  }, [url])

  const avecAudio = !!url
  const maintenant = () => Math.floor(lecteur.current?.currentTime ?? 0)
  function aller(t: number) {
    const a = lecteur.current
    if (!a) return
    a.currentTime = t
    setTemps(t)
    a.play().catch(() => {})
  }

  function ajouter(type: TypeBloc) {
    const debut = avecAudio ? maintenant() : Math.max(0, ...s.blocs.map(b => b.fin ?? b.debut))
    const b: Bloc = { id: crypto.randomUUID(), type, debut, fin: type === 'break' ? debut + DUREE_BREAK : null, details: '' }
    setArret(null)
    modifier({ blocs: [...s.blocs, b] })
    setNouveau(b.id)
  }
  const changerBloc = (id: string, m: Partial<Bloc>) => modifier({ blocs: s.blocs.map(b => (b.id === id ? { ...b, ...m } : b)) })

  function arreter(id: string) {
    if (arret === null) return
    changerBloc(id, { fin: arret })
    setArret(null)
  }

  async function supprimer() {
    clearTimeout(minuterie.current)
    aEcrire.current = null
    const { data, error } = await supabase.from('impro_scripts').delete().eq('id', s.id).select('id')
    if (error || !data?.length) { setEtat('erreur'); return }
    onSupprime()
  }

  const blocs = trierBlocs(s.blocs)
  const enCours = arret === null ? [] : blocsEnCours(s.blocs, arret)

  return (
    <>
      <div className="sc-tete">
        <button type="button" className="sc-bouton" onClick={onRetour}><Icone nom="arrow_back" />{modifiable ? 'Mes frises' : 'Les frises des autres'}</button>
        {modifiable && (
          <span role="status" className={etat === 'erreur' ? 'sc-erreur' : 'sc-doux'}>
            {etat === 'ok' ? 'Enregistré' : etat === 'attente' ? 'Enregistrement…' : 'Pas enregistré'}
            {etat === 'erreur' && <button type="button" className="sc-bouton" onClick={enregistrer}>Réessayer</button>}
          </span>
        )}
      </div>

      {modifiable
        ? <input className="sc-titre" aria-label="Titre de la frise" value={s.titre} maxLength={200} placeholder="Titre" onChange={e => modifier({ titre: e.target.value })} />
        : <h3 className="sc-titre">{s.titre || 'Sans titre'}</h3>}
      <p className="sc-doux">{modifiable ? 'Ma frise' : `Frise de ${auteur}`}{impro && impro !== s.titre ? ` · ${impro}` : ''}</p>

      <div className="sc-collant">
        {s.enregistrement_id && (
          erreurAudio
            ? <p role="alert" className="sc-erreur">{erreurAudio} <button type="button" className="sc-bouton" onClick={chargerAudio}>Réessayer</button></p>
            : url
              ? <audio ref={lecteur} src={url} controls preload="metadata" onError={() => setErreurAudio('Lecture impossible.')}
                  onLoadedMetadata={e => {
                    const d = e.currentTarget.duration
                    if (modifiable && Number.isFinite(d) && Math.abs((s.duree ?? 0) - d) > 1) modifier({ duree: Math.round(d) })
                  }} />
              : <p className="sc-doux">Chargement de l'impro… (quelques secondes)</p>
        )}
        {modifiable && (
          <div role="group" aria-label="Ajouter un élément">
            {arret === null && <><p className="sc-consigne">{avecAudio ? <>Ce qui se passe à <b>{formatTemps(temps)}</b> :</> : 'Ce qui se passe :'}</p>
            <div className="sc-types">
              {TYPES_BLOC.map(t => <button key={t.key} type="button" style={{ '--c': t.couleur } as React.CSSProperties} onClick={() => ajouter(t.key)}>{t.label}</button>)}
              {blocs.length > 0 && (
                <button type="button" className="sc-stop"
                  onClick={() => setArret(avecAudio ? maintenant() : Math.max(...s.blocs.map(b => b.fin ?? b.debut)) + 10)}>
                  <Icone nom="stop_circle" />Arrêt d'une boucle
                </button>
              )}
            </div></>}
            {arret !== null && (
              <div className="sc-arret" role="group" aria-label="Choisir ce qui s'arrête">
                <div className="sc-arret-tete">Qu'est-ce qui s'arrête à <ChampTemps label="Moment de l'arrêt" valeur={arret} onChange={v => { if (v === null) return false; setArret(v) }} /> ?
                  <button type="button" className="sc-bouton" onClick={() => setArret(null)}>Annuler</button>
                </div>
                {enCours.length ? (
                  <>
                    <div className="sc-doux">Touche-la sur la frise, ou ici :</div>
                    <div className="sc-types">
                      {enCours.map(b => <button key={b.id} type="button" style={{ '--c': typeBloc(b.type).couleur } as React.CSSProperties} onClick={() => arreter(b.id)}>{typeBloc(b.type).label}{b.details ? ` : ${b.details.slice(0, 30)}` : ''} <small>depuis {formatTemps(b.debut)}</small></button>)}
                    </div>
                  </>
                ) : <div className="sc-doux">Rien n'est en cours à ce moment-là. Change le moment, ou annule.</div>}
              </div>
            )}
          </div>
        )}
      </div>

      {blocs.length > 0 && <Frise script={s} temps={avecAudio ? temps : null} onAller={avecAudio ? aller : undefined} arret={arret} onArreter={arreter} />}

      {modifiable && !s.enregistrement_id && (
        <div className="sc-duree"><span id="sc-duree">Durée de l'impro</span><ChampTemps labelledBy="sc-duree" valeur={s.duree} vide="à préciser" onChange={v => { modifier({ duree: v || null }); return true }} /></div>
      )}

      {blocs.length === 0 ? (
        <p className="sc-vide">{!modifiable ? 'Cette frise est encore vide.' : avecAudio || s.enregistrement_id
          ? 'Lance l’écoute. Dès que quelque chose change, touche le bouton qui correspond : il se place au bon moment. Raconte ensuite ce qui se passe.'
          : 'Touche ce qui entre, puis indique à quel moment. À peu près suffit.'}</p>
      ) : (
        <ol className="sc-blocs" aria-label="Déroulé de l'impro">
          {blocs.map(b => modifiable
            ? <LigneBloc key={b.id} bloc={b} focus={b.id === nouveau && !avecAudio} onAller={avecAudio ? aller : undefined}
                onChange={m => changerBloc(b.id, m)} onSupprime={() => modifier({ blocs: s.blocs.filter(x => x.id !== b.id) })} />
            : (
              <li key={b.id} className="sc-bloc lecture" style={{ '--c': typeBloc(b.type).couleur } as React.CSSProperties}>
                {avecAudio
                  ? <button type="button" className="sc-ecoute" onClick={() => aller(b.debut)} aria-label={`Écouter à partir de ${formatTemps(b.debut)}`}><Icone nom="play_arrow" />{formatTemps(b.debut)}</button>
                  : <span className="sc-ecoute">{formatTemps(b.debut)}</span>}
                <span><strong>{typeBloc(b.type).label}</strong> <span className="sc-doux">{b.fin === null ? 'jusqu’à la fin' : `jusqu’à ${formatTemps(b.fin)}`}</span>{b.details && <span className="sc-details">{b.details}</span>}</span>
              </li>
            ))}
        </ol>
      )}

      {modifiable && <button type="button" className="sc-bouton sc-danger" onClick={() => setASupprimer(true)}><Icone nom="delete" />Supprimer cette frise</button>}
      {/* Hors de .scripts : une modale fixe y serait décalée par le conteneur */}
      {aSupprimer && createPortal(
        <div style={{ color: '#fff' }}>
          <ConfirmDialog
            request={{ title: 'Supprimer cette frise ?', message: 'La frise et tous ses éléments seront effacés. L’enregistrement de l’impro, lui, reste dans le Co-suivi.', onConfirm: supprimer }}
            onClose={() => setASupprimer(false)}
          />
        </div>, document.body)}
    </>
  )
}

/* ── Une ligne modifiable ── */

function LigneBloc({ bloc: b, focus, onAller, onChange, onSupprime }: {
  bloc: Bloc; focus: boolean; onAller?: (t: number) => void
  onChange: (m: Partial<Bloc>) => void; onSupprime: () => void
}) {
  const [erreur, setErreur] = useState('')
  const t = typeBloc(b.type)

  function fixer(m: { debut?: number; fin?: number | null }) {
    const debut = m.debut ?? b.debut
    const fin = m.fin === undefined ? b.fin : m.fin
    if (fin !== null && fin <= debut) { setErreur('La fin doit être après le début.'); return false }
    setErreur('')
    onChange(m)
    return true
  }

  return (
    <li className="sc-bloc" style={{ '--c': t.couleur } as React.CSSProperties}>
      <div className="sc-ligne">
        {onAller && <button type="button" className="sc-ecoute" onClick={() => onAller(b.debut)} aria-label={`Écouter à partir de ${formatTemps(b.debut)}`}><Icone nom="play_arrow" /></button>}
        <select aria-label="Élément" value={b.type} onChange={e => onChange({ type: e.target.value as TypeBloc })}>
          {TYPES_BLOC.map(x => <option key={x.key} value={x.key}>{x.label}</option>)}
        </select>
        <span className="sc-temps">de <ChampTemps label={`${t.label} : début`} valeur={b.debut} focus={focus} onChange={v => v !== null && fixer({ debut: v })} /></span>
        <span className="sc-temps">à <ChampTemps label={`${t.label} : fin`} valeur={b.fin} vide="la fin" onChange={v => fixer({ fin: v })} /></span>
        <button type="button" className="sc-retirer" onClick={onSupprime} aria-label={`Retirer ${t.label} à ${formatTemps(b.debut)}`} title="Retirer"><Icone nom="close" /></button>
      </div>
      <input aria-label={`${t.label} : ce qui se passe`} value={b.details} maxLength={500} placeholder="Ce qui se passe : qui chante, quel son, quelles syllabes…" onChange={e => onChange({ details: e.target.value })} />
      {erreur && <p role="alert" className="sc-erreur">{erreur}</p>}
    </li>
  )
}

/** Champ « 2:05 ». Enregistre en sortant du champ ou avec Entrée ; une valeur illisible ou refusée revient à la précédente. */
function ChampTemps({ valeur, onChange, label, labelledBy, vide, focus }: {
  valeur: number | null; onChange: (v: number | null) => boolean | void; label?: string; labelledBy?: string; vide?: string; focus?: boolean
}) {
  const affiche = valeur === null ? '' : formatTemps(valeur)
  const [texte, setTexte] = useState(affiche)
  const champ = useRef<HTMLInputElement>(null)
  useEffect(() => setTexte(affiche), [affiche])
  useEffect(() => { if (focus) champ.current?.select() }, [focus])

  function valider() {
    if (texte === affiche) return
    const v = texte.trim() ? lireTemps(texte) : null
    const refuse = v === null && (!!texte.trim() || vide === undefined)
    if (refuse || onChange(v) === false) setTexte(affiche)
    else setTexte(v === null ? '' : formatTemps(v))
  }
  return (
    <input ref={champ} className="sc-champ-temps" aria-label={label} aria-labelledby={labelledBy} value={texte} placeholder={vide ?? 'm:ss'} autoComplete="off"
      onChange={e => setTexte(e.target.value)} onBlur={valider} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }} />
  )
}

/* ── Frise ── */

function Frise({ script, temps, onAller, arret = null, onArreter }: {
  script: ScriptImpro; temps: number | null; onAller?: (t: number) => void
  arret?: number | null; onArreter?: (id: string) => void // pendant le choix : on touche la boucle qui s'arrête
}) {
  const arretables = new Set(arret === null ? [] : blocsEnCours(script.blocs, arret).map(b => b.id))
  const duree = dureeScript(script)
  const pct = (t: number) => `${Math.min(100, (t / duree) * 100)}%`
  const pas = [10, 15, 30, 60, 120, 300, 600].find(p => duree / p <= 6) ?? 1200
  const reperes = Array.from({ length: Math.floor(duree / pas) + 1 }, (_, i) => i * pas).filter(t => t === 0 || t <= duree * 0.94)

  return (
    <div className="sc-frise" role="group" aria-label="Frise de l'impro">
      {lignesFrise(script.blocs, duree).map(l => {
        const t = typeBloc(l.type)
        return (
          <div key={`${l.type}-${l.numero}`} className="sc-rang" style={{ '--c': t.couleur } as React.CSSProperties}>
            <span className="sc-nom">{t.court}{l.numero ? ` ${l.numero}` : ''}</span>
            <div className="sc-piste">
              {l.blocs.map(b => {
                const style = { left: pct(b.debut), width: pct((b.fin ?? duree) - b.debut) }
                const libelle = `${t.label}, de ${formatTemps(b.debut)} à ${b.fin === null ? 'la fin' : formatTemps(b.fin)}${b.details ? ` : ${b.details}` : ''}`
                if (arret !== null) return arretables.has(b.id)
                  ? <button key={b.id} type="button" className="sc-arretable" style={style} title={`Arrêter : ${libelle}`} aria-label={`Arrêter à ${formatTemps(arret)} : ${libelle}`} onClick={() => onArreter?.(b.id)}>{b.details}</button>
                  : <span key={b.id} className="sc-inactif" style={style}>{b.details}</span>
                return onAller
                  ? <button key={b.id} type="button" style={style} title={libelle} aria-label={`Écouter : ${libelle}`} onClick={() => onAller(b.debut)}>{b.details}</button>
                  : <span key={b.id} style={style} title={libelle}>{b.details}</span>
              })}
            </div>
          </div>
        )
      })}
      <div className="sc-rang sc-axe" aria-hidden="true">
        <span />
        <div className="sc-piste">{reperes.map(t => <i key={t} style={{ left: pct(t) }}>{formatTemps(t)}</i>)}</div>
      </div>
      {(arret ?? temps) !== null && <div className="sc-tete-lecture" aria-hidden="true"><div style={{ left: pct((arret ?? temps)!) }} /></div>}
    </div>
  )
}

function MiniFrise({ script }: { script: ScriptImpro }) {
  const duree = dureeScript(script)
  return (
    <span className="sc-mini" aria-hidden="true">
      {lignesFrise(script.blocs, duree).map(l => (
        <span key={`${l.type}-${l.numero}`}>
          {l.blocs.map(b => <i key={b.id} style={{ left: `${(b.debut / duree) * 100}%`, width: `${(((b.fin ?? duree) - b.debut) / duree) * 100}%`, background: typeBloc(b.type).couleur }} />)}
        </span>
      ))}
    </span>
  )
}

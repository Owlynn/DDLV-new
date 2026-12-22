'use client'

import { useEffect, useRef, useState } from 'react'
import { audio, getCtx, stopSilent, unlock, voiceTone } from '@/lib/cartes-harmonisation/audio'
import './GammesPiano.css'

// Schéma des gammes majeure (ionien) et mineure (éolien) sur un piano, à partir de la même fondamentale :
// tons et demi-tons au-dessus du clavier, intervalle choisi (depuis le 1) en dessous.

type Mode = 'majeur' | 'mineur'

const GAMMES: Record<Mode, { titre: string; mode: string; demiTons: number[]; noms: string[]; intervalles: string[]; note: string }> = {
  majeur: {
    titre: 'Gamme majeure', mode: 'ionien', demiTons: [0, 2, 4, 5, 7, 9, 11, 12],
    noms: ['1', '2', '3', '4', '5', '6', '7', '1'],
    intervalles: ['', 'Seconde majeure', 'Tierce majeure', 'Quarte juste', 'Quinte juste', 'Sixte majeure', 'Septième majeure', 'Octave'],
    note: 'Les demi-tons sont entre 3 et 4, et entre 7 et 1. Sur les cartes d’harmonisation, la septième majeure est notée Δ.',
  },
  mineur: {
    titre: 'Gamme mineure', mode: 'éolien', demiTons: [0, 2, 3, 5, 7, 8, 10, 12],
    noms: ['1', '2', '3m', '4', '5', '6m', '7m', '1'],
    intervalles: ['', 'Seconde majeure', 'Tierce mineure', 'Quarte juste', 'Quinte juste', 'Sixte mineure', 'Septième mineure', 'Octave'],
    note: 'Les demi-tons sont entre 2 et 3m, et entre 5 et 6m. En rose : les trois degrés un demi-ton plus bas qu’en majeur.',
  },
}
const CHANGES = [2, 5, 6] // rang des degrés qui diffèrent entre les deux gammes : tierce, sixte, septième

/* ── Noms des notes : une lettre par degré (Mi♭ et non Ré♯ en do mineur) ── */
const LETTRES = ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si']
const NATURELLES = [0, 2, 4, 5, 7, 9, 11]
const TONIQUES: [string, number][] = [['Do', 0], ['Ré♭ / Do♯', 1], ['Ré', 1], ['Mi♭', 2], ['Mi', 2], ['Fa', 3], ['Fa♯', 3], ['Sol', 4], ['La♭', 5], ['La', 5], ['Si♭', 6], ['Si', 6]]

function nomNote(tonique: number, mode: Mode, rang: number) {
  // Ré♭ mineur aurait un double bémol : on l'écrit do♯ mineur
  const lettreTonique = tonique === 1 && mode === 'mineur' ? 0 : TONIQUES[tonique][1]
  const lettre = (lettreTonique + rang) % 7
  let alt = (tonique + GAMMES[mode].demiTons[rang] - NATURELLES[lettre]) % 12
  if (alt > 6) alt -= 12
  if (alt < -6) alt += 12
  return LETTRES[lettre] + (alt === 1 ? '♯' : alt === -1 ? '♭' : '')
}

function enTons(n: number) {
  const t = Math.floor(n / 2)
  if (!t) return '½ ton'
  return `${t}${n % 2 ? ' ton' + (t > 1 ? 's' : '') + ' ½' : ' ton' + (t > 1 ? 's' : '')}`
}

/* ── Géométrie du clavier (unités du viewBox) ── */
const L = 48, H = 168, LN = 31, HN = 104, HAUT = 62, BAS = 54
const estNoire = (n: number) => [1, 3, 6, 8, 10].includes(((n % 12) + 12) % 12)

function clavier(tonique: number) {
  const debut = estNoire(tonique) ? tonique - 1 : tonique
  const fin = estNoire(tonique + 12) ? tonique + 13 : tonique + 12
  const touches: { n: number; noire: boolean; x: number }[] = [] // x : centre de la touche
  let blanches = 0
  for (let n = debut; n <= fin; n++) {
    if (estNoire(n)) touches.push({ n, noire: true, x: blanches * L })
    else touches.push({ n, noire: false, x: blanches++ * L + L / 2 })
  }
  return { touches, largeur: blanches * L }
}

export default function GammesPiano() {
  const [tonique, setTonique] = useState(0)
  const [choix, setChoix] = useState<Record<Mode, number>>({ majeur: 2, mineur: 2 })
  const [joue, setJoue] = useState<{ mode: Mode; rangs: number[]; gamme: boolean } | null>(null)
  const [muet, setMuet] = useState(false)
  const lecture = useRef<{ minuteries: ReturnType<typeof setTimeout>[]; sortie: GainNode } | null>(null)
  const essai = useRef(0)

  function arreter() {
    essai.current++
    const l = lecture.current
    lecture.current = null
    setJoue(null)
    if (!l) return
    l.minuteries.forEach(clearTimeout)
    const ctx = l.sortie.context
    l.sortie.gain.setValueAtTime(l.sortie.gain.value, ctx.currentTime)
    l.sortie.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.06)
    stopSilent()
  }
  useEffect(() => arreter, [])

  /** Joue des groupes de notes l'un après l'autre ; un groupe de deux rangs sonne ensemble. */
  async function jouer(mode: Mode, groupes: number[][], duree: number, gamme = false) {
    arreter()
    const moi = essai.current
    unlock()
    const ctx = getCtx() as AudioContext | null
    if (!ctx) { setMuet(true); return }
    await Promise.race([ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 800))])
    if (moi !== essai.current) return
    setMuet(ctx.state !== 'running')
    const sortie = ctx.createGain()
    sortie.gain.value = 0.6
    sortie.connect(audio.master as unknown as AudioNode)
    const t0 = ctx.currentTime + 0.08
    const base = 60 + tonique - (tonique > 6 ? 12 : 0)
    const minuteries = groupes.map((rangs, i) => {
      rangs.forEach(r => voiceTone(sortie, t0 + i * duree, base + GAMMES[mode].demiTons[r], duree * 0.95, 'piano'))
      return setTimeout(() => setJoue({ mode, rangs, gamme }), 80 + i * duree * 1000)
    })
    minuteries.push(setTimeout(arreter, 150 + groupes.length * duree * 1000))
    lecture.current = { minuteries, sortie }
  }

  function choisir(mode: Mode, rang: number) {
    setChoix(c => ({ ...c, [mode]: rang }))
    jouer(mode, [[0], [rang], [0, rang]], 0.75)
  }

  return (
    <div className="gammes">
      <div className="gm-reglages">
        <label htmlFor="gm-tonique">Note de départ (le 1)</label>
        <select id="gm-tonique" value={tonique} onChange={e => { arreter(); setTonique(+e.target.value) }}>
          {TONIQUES.map(([nom], i) => <option key={nom} value={i}>{nom}</option>)}
        </select>
        <ul className="gm-legende" aria-label="Légende">
          <li><span className="gm-t">T</span> un ton (2 demi-tons)</li>
          <li><span className="gm-d">½</span> un demi-ton</li>
        </ul>
      </div>
      {muet && <p className="gm-alerte" role="status">Le son est bloqué par l’appareil. Sur iPhone, vérifie l’interrupteur de silence et le volume média, puis réessaie.</p>}

      {(['majeur', 'mineur'] as Mode[]).map(mode => {
        const g = GAMMES[mode]
        const rang = choix[mode]
        const enCours = joue?.mode === mode ? joue : null
        return (
          <section key={mode} className="gm-panneau" aria-labelledby={`gm-${mode}`}>
            <header>
              <div>
                <h3 id={`gm-${mode}`}>{g.titre} <span>({g.mode})</span></h3>
                <p className="gm-note">{g.note}</p>
              </div>
              <button type="button" className="gm-ecouter" onClick={() => enCours?.gamme ? arreter() : jouer(mode, g.demiTons.map((_, i) => [i]), 0.5, true)}>
                <span className="material-symbols-outlined" aria-hidden="true">{enCours?.gamme ? 'stop' : 'play_arrow'}</span>
                {enCours?.gamme ? 'Arrêter' : 'Écouter la gamme'}
              </button>
            </header>
            <div className="gm-contenu">
              <Piano tonique={tonique} mode={mode} rang={rang} actifs={enCours?.rangs ?? []} onNote={r => (r ? choisir(mode, r) : jouer(mode, [[0]], 0.8))} />
              <div>
                <h4 id={`gm-int-${mode}`}>Intervalles à partir du 1</h4>
                <ul className="gm-intervalles" aria-labelledby={`gm-int-${mode}`}>
                  {g.intervalles.map((nom, i) => i > 0 && (
                    <li key={i}>
                      <button type="button" aria-pressed={rang === i} onClick={() => choisir(mode, i)}>
                        <b className={mode === 'mineur' && CHANGES.includes(i) ? 'gm-change' : ''}>1–{g.noms[i]}</b>
                        <span className="gm-nom">{nom}</span>
                        <span className="gm-taille">{g.demiTons[i]} demi-tons<small>{enTons(g.demiTons[i])}</small></span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}

function Piano({ tonique, mode, rang, actifs, onNote }: { tonique: number; mode: Mode; rang: number; actifs: number[]; onNote: (rang: number) => void }) {
  const g = GAMMES[mode]
  const { touches, largeur } = clavier(tonique)
  const centre = (r: number) => touches.find(t => t.n === tonique + g.demiTons[r])!.x
  const bas = HAUT + H
  const x1 = centre(0), x2 = centre(rang)
  const etiquette = `${g.intervalles[rang]} : ${g.demiTons[rang]} demi-tons`
  const demi = etiquette.length * 3.9 + 8 // demi-largeur du texte, pour qu'il ne sorte pas du dessin
  const milieu = Math.min(Math.max((x1 + x2) / 2, demi), largeur - demi)
  const suite = g.demiTons.slice(1).map((d, i) => (d - g.demiTons[i] === 2 ? 'ton' : 'demi-ton')).join(', ')

  return (
    <svg className="gm-piano" viewBox={`-2 0 ${largeur + 4} ${bas + BAS}`} role="img"
      aria-label={`${g.titre} de ${nomNote(tonique, mode, 0)} : ${g.demiTons.map((_, i) => nomNote(tonique, mode, i)).join(', ')}. Écarts : ${suite}. Intervalle montré : ${etiquette}.`}>
      {/* Tons et demi-tons entre notes voisines */}
      {g.demiTons.slice(1).map((d, i) => {
        const a = centre(i), b = centre(i + 1), m = (a + b) / 2
        const ton = d - g.demiTons[i] === 2
        return (
          <g key={i} className={ton ? 'gm-ton' : 'gm-demi'}>
            <path d={`M${a + 2} ${HAUT - 5} Q${m} ${HAUT - 48} ${b - 2} ${HAUT - 5}`} />
            <circle cx={m} cy={HAUT - 38} r={12.5} />
            <text x={m} y={HAUT - 38} dy="0.36em">{ton ? 'T' : '½'}</text>
          </g>
        )
      })}

      {/* Clavier : les noires par-dessus les blanches */}
      {[...touches].sort((a, b) => +a.noire - +b.noire).map(t => {
        const r = g.demiTons.indexOf(t.n - tonique)
        const w = t.noire ? LN : L, h = t.noire ? HN : H
        const cy = HAUT + h - (t.noire ? 40 : 50)
        const classes = ['gm-touche', t.noire ? 'noire' : 'blanche', r >= 0 && 'dedans', actifs.includes(r) && r >= 0 && 'joue', mode === 'mineur' && CHANGES.includes(r) && 'change']
        return (
          <g key={t.n} className={classes.filter(Boolean).join(' ')} onClick={r >= 0 ? () => onNote(r) : undefined}>
            <rect x={t.x - w / 2} y={HAUT} width={w} height={h} rx={t.noire ? 4 : 5} />
            {r >= 0 && (
              <>
                <circle cx={t.x} cy={cy} r={t.noire ? 13.5 : 16} />
                <text className="gm-degre" x={t.x} y={cy} dy="0.36em">{g.noms[r]}</text>
                <text className="gm-lettre" x={t.x} y={HAUT + h - (t.noire ? 10 : 13)}>{nomNote(tonique, mode, r)}</text>
              </>
            )}
          </g>
        )
      })}

      {/* Intervalle choisi, depuis le 1 */}
      <g className="gm-intervalle">
        <path d={`M${x1} ${bas + 6} V${bas + 18} H${x2} V${bas + 6}`} />
        <text x={milieu} y={bas + 40}>{etiquette}</text>
      </g>
    </svg>
  )
}

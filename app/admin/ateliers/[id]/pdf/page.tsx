'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase-client'
import { getMyTags } from '@/lib/student-access'
import { creditExercice } from '@/components/ManagerUI'
import { EXERCICE_COLUMNS, fetchNotions, type Exercice, type Notion } from '@/lib/suivi'
import { ATELIER_COLUMNS, estUnJeu, formatDateLongue, formatDuree, formatHeure, horaires, idEtiquetteJeu, type Atelier } from '@/lib/ateliers'

// Version imprimable d'un atelier, aux couleurs de Donner de la Voix.
// « Télécharger en PDF » ouvre l'impression du navigateur : choisir « Enregistrer au format PDF ».

const VIOLET = '#5b2ab5'
const ROSE = '#cf3594'
const OR = '#d99a1e'
const ENCRE = '#24123f'

export default function AtelierPdfPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [atelier, setAtelier] = useState<Atelier | null>(null)
  const [exercices, setExercices] = useState<Map<string, Exercice>>(new Map())
  const [notions, setNotions] = useState<Notion[]>([])
  const [error, setError] = useState('')
  const [avecDescriptions, setAvecDescriptions] = useState(true)
  const [avecNotes, setAvecNotes] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.push('/espace-eleve'); return }
      if (!(await getMyTags(session.user.id)).includes('admin')) { router.replace('/eleve'); return }
      const { data, error } = await supabase.from('ateliers').select(ATELIER_COLUMNS).eq('id', id).maybeSingle()
      if (error || !data) { setError(error?.message ?? 'Atelier introuvable.'); return }
      const a = data as Atelier
      const ids = [...new Set(a.deroule.flatMap(el => (el.type === 'exercice' ? [el.exercice_id] : [])))]
      const [e, n] = await Promise.all([
        ids.length ? supabase.from('exercices').select(EXERCICE_COLUMNS).in('id', ids) : Promise.resolve({ data: [] }),
        fetchNotions(),
      ])
      setExercices(new Map(((e.data ?? []) as Exercice[]).map(x => [x.id, x])))
      setNotions(n)
      setAtelier(a)
      document.title = `Atelier – ${a.titre}${a.date ? ` – ${new Date(`${a.date}T12:00:00`).toLocaleDateString('fr-FR')}` : ''}`
    })
  }, [id, router])

  const idJeu = idEtiquetteJeu(notions)
  const h = atelier ? horaires(atelier) : null
  const aDesHoraires = !!h && h.starts.length > 0 && h.starts[0] != null

  return (
    <div className="atelier-pdf-root">
      <style>{css}</style>

      {/* Barre d'outils (écran seulement) */}
      <div className="atelier-pdf-toolbar">
        <button type="button" onClick={() => (window.history.length > 1 ? window.history.back() : window.close())} className="atelier-pdf-btn ghost">
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_back</span>
          Retour
        </button>
        <span style={{ flex: 1 }} />
        <label><input type="checkbox" checked={avecDescriptions} onChange={e => setAvecDescriptions(e.target.checked)} /> Descriptions des exercices</label>
        <label><input type="checkbox" checked={avecNotes} onChange={e => setAvecNotes(e.target.checked)} /> Notes</label>
        <button type="button" onClick={() => window.print()} disabled={!atelier} className="atelier-pdf-btn">
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>picture_as_pdf</span>
          Télécharger en PDF
        </button>
      </div>

      {error && <p style={{ textAlign: 'center', color: '#b91c1c', marginTop: '3rem' }}>{error}</p>}
      {!atelier && !error && <p style={{ textAlign: 'center', color: '#6b5a85', marginTop: '3rem' }}>Chargement…</p>}

      {atelier && h && (
        <article className="atelier-pdf-page">
          <header className="atelier-pdf-header">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/logo-ddlv.png" alt="Donner de la Voix – Voix & créativité" className="atelier-pdf-logo" />
            <h1>{atelier.titre}</h1>
            <p className="atelier-pdf-meta">
              {[
                atelier.date ? formatDateLongue(atelier.date) : null,
                aDesHoraires && atelier.deroule.length ? `${formatHeure(h.starts[0]!)} – ${formatHeure(h.fin!)}` : null,
              ].filter(Boolean).join(' · ')}
            </p>
          </header>

          {atelier.description?.trim() && <p className="atelier-pdf-description">{atelier.description}</p>}

          <h2 className="atelier-pdf-section">Déroulé</h2>

          {atelier.deroule.length === 0 ? (
            <p style={{ color: '#6b5a85' }}>Le déroulé est vide.</p>
          ) : (
            <ol className="atelier-pdf-timeline">
              {atelier.deroule.map((el, i) => {
                const ex = el.type === 'exercice' ? exercices.get(el.exercice_id) : undefined
                const jeu = estUnJeu(ex, idJeu)
                const kind = el.type === 'pause' ? 'pause' : jeu ? 'jeu' : 'exercice'
                return (
                  <li key={i} className={`atelier-pdf-item ${kind}`}>
                    <div className="atelier-pdf-time">{aDesHoraires ? formatHeure(h.starts[i]!) : ''}</div>
                    <div className="atelier-pdf-rail"><span className="atelier-pdf-dot" /></div>
                    <div className="atelier-pdf-body">
                      <div className="atelier-pdf-title-row">
                        {el.type === 'pause' ? (
                          <span className="atelier-pdf-pause">☕ {el.libelle || 'Pause'}</span>
                        ) : (
                          <span className="atelier-pdf-title">{ex?.titre ?? 'Exercice'}</span>
                        )}
                        {jeu && <span className="atelier-pdf-chip">Jeu</span>}
                        <span className="atelier-pdf-duree">{formatDuree(el.duree || 0)}</span>
                      </div>
                      {ex && creditExercice(ex) && <p className="atelier-pdf-credit">{creditExercice(ex)}</p>}
                      {el.type === 'exercice' && avecNotes && el.note?.trim() && <p className="atelier-pdf-note">{el.note}</p>}
                      {el.type === 'exercice' && avecDescriptions && ex?.description?.trim() && <p className="atelier-pdf-text">{ex.description}</p>}
                    </div>
                  </li>
                )
              })}
              <li className="atelier-pdf-item fin">
                <div className="atelier-pdf-time">{aDesHoraires ? formatHeure(h.fin!) : ''}</div>
                <div className="atelier-pdf-rail"><span className="atelier-pdf-dot" /></div>
                <div className="atelier-pdf-body"><span className="atelier-pdf-pause">Fin de l'atelier · {formatDuree(h.total)}</span></div>
              </li>
            </ol>
          )}

          <footer className="atelier-pdf-footer">
            <span>Donner de la Voix · Voix &amp; créativité</span>
            <span>donnerdelavoix.fr</span>
          </footer>
        </article>
      )}
    </div>
  )
}

const css = `
.atelier-pdf-root {
  position: fixed; inset: 0; z-index: 10000; overflow: auto;
  background: #ebe4f5; color: ${ENCRE};
  font-family: 'Josefin Sans', system-ui, sans-serif;
  padding: 0 1rem 3rem;
}
.atelier-pdf-toolbar {
  position: sticky; top: 0; z-index: 1; max-width: 210mm; margin: 0 auto 1.25rem;
  display: flex; flex-wrap: wrap; align-items: center; gap: 0.9rem;
  padding: 0.8rem 0; background: #ebe4f5; font-size: 0.85rem;
}
.atelier-pdf-toolbar label { display: inline-flex; align-items: center; gap: 0.35rem; cursor: pointer; }
.atelier-pdf-toolbar input { accent-color: ${ROSE}; width: 16px; height: 16px; }
.atelier-pdf-btn {
  display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.55rem 1rem; border-radius: 0.7rem;
  border: none; background: linear-gradient(135deg, ${VIOLET}, ${ROSE}); color: #fff;
  font: 600 0.85rem 'Josefin Sans', sans-serif; cursor: pointer;
}
.atelier-pdf-btn.ghost { background: transparent; color: ${VIOLET}; border: 1px solid rgba(91,42,181,0.35); font-weight: 500; }

.atelier-pdf-page {
  max-width: 210mm; margin: 0 auto; background: #fff; border-radius: 6px;
  box-shadow: 0 10px 40px rgba(36,18,63,0.18); padding: 14mm 15mm 12mm;
}
.atelier-pdf-header {
  background: linear-gradient(120deg, ${VIOLET} 0%, #8b3bb0 55%, ${ROSE} 100%);
  color: #fff; border-radius: 14px; padding: 9mm 10mm 8mm; margin-bottom: 8mm;
}
.atelier-pdf-logo { display: block; width: 62mm; height: auto; margin: -2mm 0 5mm -2mm; }
.atelier-pdf-header h1 { font-size: 24pt; line-height: 1.15; font-weight: 700; margin: 0 0 2mm; letter-spacing: 0.01em; }
.atelier-pdf-meta { margin: 0; font-size: 11.5pt; opacity: 0.92; }
.atelier-pdf-meta::first-letter { text-transform: uppercase; }
.atelier-pdf-description { font-size: 11pt; line-height: 1.6; white-space: pre-wrap; margin: 0 0 7mm; color: #3b2a57; }
.atelier-pdf-section {
  font-size: 9.5pt; font-weight: 600; letter-spacing: 0.18em; text-transform: uppercase; color: ${ROSE};
  margin: 0 0 4mm; padding-bottom: 2mm; border-bottom: 1.5px solid rgba(207,53,148,0.25);
}

.atelier-pdf-timeline { list-style: none; margin: 0; padding: 0; }
.atelier-pdf-item { display: grid; grid-template-columns: 15mm 7mm 1fr; break-inside: avoid; page-break-inside: avoid; }
.atelier-pdf-time { padding-top: 1.2mm; font-size: 11pt; font-weight: 700; color: ${VIOLET}; font-variant-numeric: tabular-nums; }
.atelier-pdf-rail { position: relative; display: flex; justify-content: center; }
.atelier-pdf-rail::before { content: ''; position: absolute; top: 0; bottom: 0; width: 2px; background: linear-gradient(${VIOLET}55, ${ROSE}55); }
.atelier-pdf-item:first-child .atelier-pdf-rail::before { top: 2.4mm; }
.atelier-pdf-item.fin .atelier-pdf-rail::before { bottom: auto; height: 2.4mm; }
.atelier-pdf-dot { position: relative; margin-top: 1.5mm; width: 3.4mm; height: 3.4mm; border-radius: 50%; background: ${ROSE}; box-shadow: 0 0 0 1.2mm #fff; }
.atelier-pdf-item.jeu .atelier-pdf-dot { background: ${OR}; }
.atelier-pdf-item.pause .atelier-pdf-dot { background: #fff; border: 1.5px solid #b9a9d3; }
.atelier-pdf-item.fin .atelier-pdf-dot { background: ${VIOLET}; border-radius: 1px; transform: rotate(45deg); width: 3mm; height: 3mm; }
.atelier-pdf-body { padding: 0 0 5mm 2mm; min-width: 0; }
.atelier-pdf-item.pause .atelier-pdf-body { padding-bottom: 4mm; }
.atelier-pdf-title-row { display: flex; align-items: baseline; gap: 2.5mm; }
.atelier-pdf-title { font-size: 12.5pt; font-weight: 600; color: ${ENCRE}; }
.atelier-pdf-pause { font-size: 11pt; font-style: italic; color: #7a6a96; }
.atelier-pdf-chip {
  font-size: 7.5pt; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;
  padding: 0.5mm 2mm; border-radius: 999px; color: #8a5a00; background: #fbecc8;
}
.atelier-pdf-duree { margin-left: auto; font-size: 9.5pt; color: #8b7aa8; white-space: nowrap; }
.atelier-pdf-credit { margin: 0.6mm 0 0; font-size: 8.5pt; color: #9a8bb5; letter-spacing: 0.02em; }
.atelier-pdf-note { margin: 1.2mm 0 0; font-size: 10pt; color: ${ROSE}; font-weight: 500; }
.atelier-pdf-text { margin: 1.2mm 0 0; font-size: 9.5pt; line-height: 1.55; color: #4d3f66; white-space: pre-wrap; }
.atelier-pdf-footer {
  display: flex; justify-content: space-between; margin-top: 6mm; padding-top: 3mm;
  border-top: 1px solid rgba(91,42,181,0.15); font-size: 8.5pt; color: #8b7aa8; letter-spacing: 0.04em;
}

@page { size: A4; margin: 12mm; }
@media print {
  html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
  body > *:not(.atelier-pdf-root) { display: none !important; }
  .atelier-pdf-root { position: static; overflow: visible; padding: 0; background: #fff; }
  .atelier-pdf-toolbar { display: none !important; }
  .atelier-pdf-page { max-width: none; box-shadow: none; border-radius: 0; padding: 0; }
  .atelier-pdf-root, .atelier-pdf-root * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}
`

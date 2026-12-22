import { normaliser } from '@/components/ManagerUI'
import type { Exercice, Notion } from '@/lib/suivi'

// Table public.ateliers (voir supabase/migrations/20261222_ateliers.sql) : préparation des ateliers ponctuels.
// Réservée aux admins (RLS).

export type ElementDeroule =
  | { type: 'exercice'; exercice_id: string; duree: number; note?: string }
  | { type: 'pause'; libelle: string; duree: number }

export interface Atelier {
  id: string
  titre: string
  description: string | null
  date: string | null // 'YYYY-MM-DD'
  heure_debut: string | null // 'HH:MM' ou 'HH:MM:SS'
  deroule: ElementDeroule[]
  updated_at?: string
}

export const ATELIER_COLUMNS = 'id, titre, description, date, heure_debut, deroule, updated_at'

export const DUREE_EXERCICE_DEFAUT = 20
export const DUREE_PAUSE_DEFAUT = 15

/** Libellé de l'étiquette qui marque un exercice comme « jeu » (créée par la migration). */
export const LIBELLE_JEU = 'Jeu'

export function idEtiquetteJeu(notions: Notion[]) {
  return notions.find(n => normaliser(n.libelle) === normaliser(LIBELLE_JEU))?.id ?? null
}

export function estUnJeu(exercice: Exercice | undefined, idJeu: string | null) {
  return !!exercice && !!idJeu && exercice.notions_objectifs.includes(idJeu)
}

/** 'HH:MM[:SS]' → minutes depuis minuit. */
export function enMinutes(heure: string | null | undefined) {
  const m = /^(\d{1,2}):(\d{2})/.exec(heure ?? '')
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/** Minutes depuis minuit → '10h05'. */
export function formatHeure(minutes: number) {
  const m = ((minutes % 1440) + 1440) % 1440
  return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`
}

/** 95 → '1 h 35', 20 → '20 min'. */
export function formatDuree(minutes: number) {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
}

/** Heure de début de chaque élément (null si l'atelier n'a pas d'heure de début), et heure de fin. */
export function horaires(atelier: Pick<Atelier, 'heure_debut' | 'deroule'>) {
  const debut = enMinutes(atelier.heure_debut)
  let t = debut ?? 0
  const starts = atelier.deroule.map(el => {
    const s = t
    t += el.duree || 0
    return debut == null ? null : s
  })
  return { starts, fin: debut == null ? null : t, total: t - (debut ?? 0) }
}

/** '2026-12-22' → 'mardi 22 décembre 2026'. */
export function formatDateLongue(date: string | null) {
  if (!date) return ''
  return new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

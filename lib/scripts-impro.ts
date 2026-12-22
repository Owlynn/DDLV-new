// Scripts d'impro (table impro_scripts, voir supabase/migrations/20261222_impro_scripts.sql) :
// la structure d'une impro, bloc par bloc, avec les timings.

export type TypeBloc = 'solo' | 'rythmique' | 'basse' | 'boucle' | 'harmonie' | 'break' | 'autre'

/**
 * Ce qui peut entrer dans une impro, dans l'ordre des boutons et des lignes de la frise. Volontairement large :
 * le détail (beatbox, tapis, syllabes, qui…) se dit dans le commentaire. En ajouter un ici suffit.
 */
export const TYPES_BLOC: { key: TypeBloc; label: string; court: string; couleur: string }[] = [
  { key: 'solo', label: 'Solo', court: 'Solo', couleur: '#f07cc0' },
  { key: 'rythmique', label: 'Boucle rythmique', court: 'Rythmique', couleur: '#f0a830' },
  { key: 'basse', label: 'Basse', court: 'Basse', couleur: '#e98a6d' },
  { key: 'boucle', label: 'Boucle mélodique', court: 'Mélodique', couleur: '#4db8c8' },
  { key: 'harmonie', label: 'Harmonie', court: 'Harmonie', couleur: '#82b4ff' },
  { key: 'break', label: 'Break', court: 'Break', couleur: '#a9a3b8' },
  { key: 'autre', label: 'Autre', court: 'Autre', couleur: '#e2dcec' },
]
/** Durée d'un break quand on l'ajoute (secondes) ; les autres durent jusqu'à ce qu'on indique leur arrêt. */
export const DUREE_BREAK = 3
export const typeBloc = (key: TypeBloc) => TYPES_BLOC.find(t => t.key === key) ?? TYPES_BLOC[TYPES_BLOC.length - 1]

export interface Bloc {
  id: string
  type: TypeBloc
  debut: number // secondes
  fin: number | null // null : jusqu'à la fin de l'impro
  details: string
}

export interface ScriptImpro {
  id: string
  auteur_id: string
  enregistrement_id: string | null
  titre: string
  duree: number | null
  blocs: Bloc[]
  remarques: string
  created_at: string
  updated_at: string
}

export const SCRIPT_COLUMNS = 'id, auteur_id, enregistrement_id, titre, duree, blocs, remarques, created_at, updated_at'

/** 125 → « 2:05 » */
export function formatTemps(s: number) {
  const n = Math.max(0, Math.floor(s))
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`
}

/** « 2:05 », « 2m », « 2m05 », « 2'05 », « 45s » ou « 2 » (minutes) → secondes ; null si illisible. */
export function lireTemps(texte: string): number | null {
  const t = texte.trim().toLowerCase().replace(/\s+/g, '')
  let m = t.match(/^(\d{1,3})s(?:ec)?$/)
  if (m) return +m[1]
  m = t.match(/^(\d{1,3})(?:(?::|min|mn|m|'|h)(\d{1,2})?(?:s|"|'')?)?$/)
  if (!m || (m[2] && +m[2] > 59)) return null
  return +m[1] * 60 + (m[2] ? +m[2] : 0)
}

export const trierBlocs = (blocs: Bloc[]) => [...blocs].sort((a, b) => a.debut - b.debut)

/** Durée affichée : celle de l'impro si elle est connue, sinon de quoi voir tous les blocs. */
export function dureeScript(s: Pick<ScriptImpro, 'duree' | 'blocs'>) {
  const dernier = Math.max(0, ...s.blocs.map(b => b.fin ?? b.debut + 20))
  return Math.max(s.duree ?? 0, s.duree ? Math.max(0, ...s.blocs.map(b => b.fin ?? b.debut)) : dernier, 30)
}

/** Lignes de la frise : une par élément, dédoublée si deux blocs du même élément se chevauchent. */
export function lignesFrise(blocs: Bloc[], duree: number): { type: TypeBloc; numero: number; blocs: Bloc[] }[] {
  return TYPES_BLOC.flatMap(({ key }) => {
    const lignes: Bloc[][] = []
    for (const b of trierBlocs(blocs.filter(x => typeBloc(x.type).key === key))) {
      const libre = lignes.find(l => { const d = l[l.length - 1]; return (d.fin ?? duree) <= b.debut })
      if (libre) libre.push(b)
      else lignes.push([b])
    }
    return lignes.map((l, i) => ({ type: key, numero: lignes.length > 1 ? i + 1 : 0, blocs: l }))
  })
}

/** Ce qui sonne à l'instant t et peut donc s'arrêter. */
export const blocsEnCours = (blocs: Bloc[], t: number) =>
  trierBlocs(blocs).filter(b => b.type !== 'break' && b.debut < t && (b.fin === null || b.fin > t))

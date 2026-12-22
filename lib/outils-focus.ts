// Outils de la Formation Focus, affichés dans l'espace élève (/eleve/formation-focus/outils) et dans /admin → Formation Focus → Outils.
// Ajouter un outil : une ligne ici, son composant dans components/eleve/FocusOutils.tsx,
// et sa page dans app/eleve/formation-focus/outils/<slug>/page.tsx.

export type OutilSlug = 'gammes' | 'cartes-harmonisation'

export interface OutilFocus {
  slug: OutilSlug
  label: string
  description: string // sur la liste des outils
  intro: string // en haut de l'outil
  icon: string // nom d'icône Material Symbols
}

export const OUTILS_FOCUS: OutilFocus[] = [
  {
    slug: 'gammes',
    label: 'Gammes majeure et mineure',
    description: 'Les deux gammes sur un piano, avec les tons, les demi-tons et tous les intervalles, à voir et à écouter.',
    intro: 'Les deux gammes sur un piano, à partir de la même note. Touche un intervalle pour le voir et l’entendre.',
    icon: 'piano',
  },
  {
    slug: 'cartes-harmonisation',
    label: "Cartes d'harmonisation",
    description: '212 cartes pour chanter des accords à trois voix dans six modes. Écoute les trois voix, ou coupe-en une pour la chanter.',
    intro: 'Des boucles de 3 ou 4 accords à chanter à trois voix, dans six modes, avec des mouvements conjoints seulement. Écoute les trois voix, ou coupe-en une pour la chanter toi-même.',
    icon: 'view_column',
  },
]

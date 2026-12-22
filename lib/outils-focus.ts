// Outils de la Formation Focus, affichés dans l'espace élève (/eleve/formation-focus/outils) et dans /admin → Formation Focus → Outils.
// Ajouter un outil : une ligne ici, son composant dans components/eleve/FocusOutils.tsx,
// et sa page dans app/eleve/formation-focus/outils/<slug>/page.tsx.

export type OutilSlug = 'scripts' | 'intervalles' | 'gammes' | 'ressources' | 'cartes-harmonisation'

export interface OutilFocus {
  slug: OutilSlug
  label: string
  description: string // sur la liste des outils
  intro: string // en haut de l'outil
  icon: string // nom d'icône Material Symbols
}

export const OUTILS_FOCUS: OutilFocus[] = [
  {
    slug: 'scripts',
    label: 'Scripter une impro',
    description: 'Écoute une impro et note ce qui entre, à quel moment, pour voir sa structure et pouvoir la rejouer en groupe.',
    intro: 'Écoute une impro et note ce qui s’y passe : un solo au début, une boucle rythmique à 2 min, puis une harmonie… Les timings peuvent être approximatifs. Tout le groupe peut voir ta frise.',
    icon: 'view_timeline',
  },
  {
    slug: 'intervalles',
    label: "Bibliothèque d'intervalles",
    description: 'Des morceaux connus pour reconnaître chaque intervalle, en montant et en descendant. Tu peux aussi ajouter les tiens.',
    intro: 'Écoute l’intervalle, puis trouve le morceau qui te parle le plus. Tu peux ajouter les tiens : tout le groupe les verra.',
    icon: 'library_music',
  },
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
  {
    slug: 'ressources',
    label: 'Ressources',
    description: 'Des applis et des sites pour travailler sa justesse, son oreille et l’harmonie.',
    intro: 'Des applis et des sites pour travailler sa justesse, son oreille et l’harmonie entre les séances.',
    icon: 'bookmarks',
  },
]

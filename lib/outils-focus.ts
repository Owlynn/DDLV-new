// Outils de la section « Outils » de la Formation Focus (/eleve/formation-focus/outils).
// Ajouter un outil : une ligne ici, et sa page dans app/eleve/formation-focus/outils/<outil>/page.tsx.

export interface OutilFocus {
  href: string
  label: string
  description: string
  icon: string // nom d'icône Material Symbols
}

export const OUTILS_FOCUS: OutilFocus[] = [
  {
    href: '/eleve/formation-focus/outils/cartes-harmonisation',
    label: "Cartes d'harmonisation",
    description: '212 cartes pour chanter des accords à trois voix dans six modes. Écoute les trois voix, ou coupe-en une pour la chanter.',
    icon: 'view_column',
  },
]

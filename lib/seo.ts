import type { Metadata } from 'next'

// Réglages de partage communs à toutes les pages publiques.
// Next remplace en entier `openGraph` et `twitter` quand une page les redéfinit :
// sans ces valeurs, chaque page perdait l'image de partage du site.
export const DEFAULT_SHARE_IMAGE = {
  url: '/opengraph-image',
  width: 1200,
  height: 630,
  alt: 'Donner de la Voix, circlesongs, chant et improvisation vocale à Toulouse',
}

export const sharedOpenGraph = {
  siteName: 'Donner de la Voix',
  locale: 'fr_FR',
  type: 'website',
  images: [DEFAULT_SHARE_IMAGE],
} satisfies Metadata['openGraph']

export const sharedTwitter = {
  card: 'summary_large_image',
  images: [DEFAULT_SHARE_IMAGE.url],
} satisfies Metadata['twitter']

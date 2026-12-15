import type { Metadata } from 'next'
import { sharedOpenGraph, sharedTwitter } from '@/lib/seo'

// La page Contact est un composant client : elle ne peut pas déclarer ses balises.
// Sans ce layout, elle reprenait le titre et la canonique de l'accueil.
const title = 'Contact, cours de chant à Toulouse'
const description = 'Une question sur les cours de chant, les stages et ateliers d\'improvisation vocale ou les circlesongs à Toulouse ? Écrivez à Donner de la Voix.'
const url = 'https://donnerdelavoix.fr/contact'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { ...sharedOpenGraph, title, description, url },
  twitter: { ...sharedTwitter, title, description },
}

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children
}

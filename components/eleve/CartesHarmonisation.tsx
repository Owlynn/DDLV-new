'use client'

import { useEffect, useRef } from 'react'
import { monterCartes } from '@/lib/cartes-harmonisation/cartes'
import './CartesHarmonisation.css'

// Cartes d'harmonisation : l'outil du dépôt music-tools (lib/cartes-harmonisation/), habillé pour l'espace élève.
// L'outil gère lui-même son affichage et son son dans la div ; React ne fait que le monter et l'arrêter.

export default function CartesHarmonisation() {
  const racine = useRef<HTMLDivElement>(null)

  useEffect(() => (racine.current ? monterCartes(racine.current) : undefined), [])

  return (
    <div className="cartes-harmo">
      <div ref={racine} className="disposition" />
    </div>
  )
}

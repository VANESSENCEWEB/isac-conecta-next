'use client'

import { useFiltrosStore } from '@/store/useFiltrosStore'
import './OrdenarVitrine.css'

export default function OrdenarVitrine() {
  const ordem = useFiltrosStore((estado) => estado.ordem)
  const escolherOrdem = useFiltrosStore((estado) => estado.escolherOrdem)

  return (
    <div className="ordenar-vitrine">
      <label htmlFor="ordem">Ordenar por</label>
      <select id="ordem" value={ordem} onChange={(evento) => escolherOrdem(evento.target.value)}>
        <option value="recentes">Mais recentes</option>
        <option value="menor-preco">Menor preço</option>
        <option value="maior-preco">Maior preço</option>
      </select>
    </div>
  )
}

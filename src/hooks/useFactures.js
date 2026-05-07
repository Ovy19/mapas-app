import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

function nextNumero(existing) {
  const year = new Date().getFullYear()
  const nums = existing
    .map(f => {
      const m = f.numero?.match(/FAC-\d{4}-(\d+)/)
      return m ? parseInt(m[1], 10) : 0
    })
    .filter(Boolean)
  const next = nums.length ? Math.max(...nums) + 1 : 1
  return `FAC-${year}-${String(next).padStart(3, '0')}`
}

export function useFactures() {
  const [factures, setFactures] = useState([])
  const [loading, setLoading]   = useState(true)

  const fetch = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('factures')
      .select('*')
      .order('created_at', { ascending: false })
    setFactures(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])

  async function createFacture(payload) {
    const numero = nextNumero(factures)
    const { data, error } = await supabase
      .from('factures')
      .insert({ ...payload, numero })
      .select()
      .single()
    if (error) throw error
    setFactures(prev => [data, ...prev])
    return data
  }

  async function updateStatut(id, statut) {
    const { error } = await supabase.from('factures').update({ statut }).eq('id', id)
    if (error) throw error
    setFactures(prev => prev.map(f => f.id === id ? { ...f, statut } : f))
  }

  function getNextNumero() {
    return nextNumero(factures)
  }

  // CA mensuel courant
  const currentMonth = new Date().getMonth()
  const currentYear  = new Date().getFullYear()
  const caMois = factures
    .filter(f => {
      const d = new Date(f.date_facturation)
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear
    })
    .reduce((acc, f) => acc + (f.montant_ht || 0), 0)

  const impayees = factures.filter(f => f.statut === 'En attente')

  return { factures, loading, createFacture, updateStatut, getNextNumero, caMois, impayees, refresh: fetch }
}

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useProspects() {
  const [prospects, setProspects] = useState([])
  const [loading, setLoading]     = useState(true)

  const fetch = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('prospects')
      .select('*')
      .order('date_relance', { ascending: true, nullsFirst: false })
    setProspects(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])

  async function createProspect(payload) {
    const { data, error } = await supabase
      .from('prospects')
      .insert({ ...payload, historique: [] })
      .select()
      .single()
    if (error) throw error
    await fetch()
    return data
  }

  async function updateProspect(id, payload) {
    const { error } = await supabase.from('prospects').update(payload).eq('id', id)
    if (error) throw error
    await fetch()
  }

  async function addHistorique(id, note, type = 'note') {
    const prospect = prospects.find(p => p.id === id)
    if (!prospect) return
    const entry = {
      date: new Date().toISOString(),
      type,
      note,
    }
    const historique = [entry, ...(prospect.historique ?? [])]
    await updateProspect(id, { historique })
  }

  async function deleteProspect(id) {
    await supabase.from('prospects').delete().eq('id', id)
    setProspects(prev => prev.filter(p => p.id !== id))
  }

  // Prospects à relancer aujourd'hui ou en retard
  const today = new Date().toISOString().slice(0, 10)
  const aRelancer = prospects.filter(p =>
    p.date_relance && p.date_relance <= today &&
    !['Converti', 'Perdu'].includes(p.statut)
  )

  return { prospects, loading, createProspect, updateProspect, addHistorique, deleteProspect, aRelancer, refresh: fetch }
}

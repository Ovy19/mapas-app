import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useClients() {
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('clients')
      .select(`*, factures:factures(montant_ht, statut, date_facturation)`)
      .order('created_at', { ascending: false })

    const enriched = (data ?? []).map(c => ({
      ...c,
      ca_total: (c.factures ?? []).reduce((acc, f) => acc + (f.montant_ht || 0), 0),
      dernier_contact: (c.factures ?? [])
        .map(f => f.date_facturation)
        .sort()
        .reverse()[0] ?? c.dernier_contact,
    }))

    setClients(enriched)
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])

  async function createClient(payload) {
    const { data, error } = await supabase
      .from('clients')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    await fetch()
    return data
  }

  async function updateClient(id, payload) {
    const { error } = await supabase.from('clients').update(payload).eq('id', id)
    if (error) throw error
    await fetch()
  }

  return { clients, loading, createClient, updateClient, refresh: fetch }
}

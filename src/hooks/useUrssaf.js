import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useUrssaf() {
  const [declarations, setDeclarations] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('declarations_urssaf')
      .select('*')
      .order('created_at', { ascending: false })
    setDeclarations(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])

  const pending = declarations.find(d => d.statut === 'À déclarer')
  const totalPaye = declarations
    .filter(d => d.statut === 'Payé')
    .reduce((acc, d) => acc + (d.cotisations || 0), 0)

  return { declarations, loading, pending, totalPaye, refresh: fetch }
}

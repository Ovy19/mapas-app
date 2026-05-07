import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useDossiers() {
  const [dossiers, setDossiers] = useState([])
  const [loading, setLoading]   = useState(true)

  const fetch = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('dossiers')
      .select(`*, documents(*)`)
      .order('created_at', { ascending: true })
    setDossiers(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])

  async function toggleDocument(docId, done) {
    const { error } = await supabase
      .from('documents')
      .update({ done })
      .eq('id', docId)
    if (error) throw error
    setDossiers(prev =>
      prev.map(d => ({
        ...d,
        documents: (d.documents ?? []).map(doc =>
          doc.id === docId ? { ...doc, done } : doc
        ),
      }))
    )
  }

  return { dossiers, loading, toggleDocument, refresh: fetch }
}

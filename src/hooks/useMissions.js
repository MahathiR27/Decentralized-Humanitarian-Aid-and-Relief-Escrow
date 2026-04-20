import { useState, useEffect, useCallback } from 'react'
import { useWeb3 } from '../context/Web3Context.jsx'

function toEth(bn) {
  try {
    return window.Web3.utils.fromWei(bn.toString(), 'ether')
  } catch {
    return '0'
  }
}

export function useMissions() {
  const { instance } = useWeb3()
  const [missions, setMissions] = useState([])
  const [loading, setLoading] = useState(false)

  const fetchAll = useCallback(async () => {
    if (!instance) return
    setLoading(true)
    try {
      const nextIdBn = await instance.nextMissionId()
      const total = Number(nextIdBn)

      if (total <= 1) {
        setMissions([])
        return
      }

      const ids = Array.from({ length: total - 1 }, (_, i) => i + 1)
      const results = await Promise.all(
        ids.map(async (id) => {
          const m = await instance.getMissionInfo(id)
          return {
            id,
            category: m.category,
            maxBudget: m.maxBudget,
            maxBudgetEth: toEth(m.maxBudget),
            region: m.region,
            status: Number(m.status),
            donor: m.donor.toLowerCase(),
            selectedAgency: m.selectedAgency.toLowerCase(),
            selectedBidAmount: m.selectedBidAmount,
            selectedBidEth: toEth(m.selectedBidAmount),
            delivered: m.delivered,
            donorApproved: m.donorApproved,
          }
        })
      )
      setMissions(results)
    } catch (err) {
      console.error('fetchAll error:', err)
    } finally {
      setLoading(false)
    }
  }, [instance])

  // Initial fetch
  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  // Auto-refresh via contract events
  useEffect(() => {
    if (!instance) return
    let sub = null
    try {
      sub = instance.contract.events.allEvents({ fromBlock: 'latest' })
      sub.on('data', fetchAll)
      sub.on('error', (e) => console.warn('Event error:', e))
    } catch (e) {
      console.warn('Event subscription unavailable:', e.message)
    }
    return () => {
      if (sub?.removeAllListeners) sub.removeAllListeners()
    }
  }, [instance, fetchAll])

  return { missions, loading, refetch: fetchAll }
}

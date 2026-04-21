// Custom hook that fetches all missions from the contract and keeps them in sync.
// Used by every page and MissionFeed — one source of truth for mission data.
import { useState, useEffect, useCallback } from 'react'
import { ethers } from 'ethers'
import { useWeb3 } from '../lib/web3.jsx'

// Safe conversion from BigNumber (returned by contract) to ETH string.
const toEth = (bn) => {
  try {
    return ethers.formatEther(bn)
  } catch {
    return '0'
  }
}

export const useMissions = () => {
  const { instance, provider } = useWeb3()
  const [missions, setMissions] = useState([])
  const [loading, setLoading] = useState(false)

  // Fetches all missions by looping from ID 1 to nextMissionId-1.
  // getMissionInfo is a contract view function — no gas cost, no MetaMask popup.
  const fetchAll = useCallback(async () => {
    if (!instance) return
    setLoading(true)
    try {
      const total = Number(await instance.nextMissionId())
      if (total <= 1) { setMissions([]); return }  // no missions posted yet

      const ids = Array.from({ length: total - 1 }, (_, i) => i + 1)

      // Fetch all missions in parallel for speed
      const results = await Promise.all(
        ids.map(async (id) => {
          const m = await instance.getMissionInfo(id)
          return {
            id,
            category: m.category,
            maxBudget: m.maxBudget,
            maxBudgetEth: toEth(m.maxBudget),         // human-readable ETH string
            region: m.region,
            status: Number(m.status),                  // convert BigNumber to JS number for comparisons
            donor: m.donor.toLowerCase(),              // lowercase for reliable address comparison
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

  // Initial fetch when contract instance is ready
  useEffect(() => { fetchAll() }, [fetchAll])

  // Re-fetch on every new Ganache block so the UI updates automatically after any transaction.
  // Replaces the tutorial's listenForEvents() approach — simpler and works with any contract change.
  useEffect(() => {
    if (!provider) return
    provider.on('block', fetchAll)
    return () => provider.off('block', fetchAll)  // cleanup on unmount
  }, [provider, fetchAll])

  return { missions, loading, refetch: fetchAll }
}

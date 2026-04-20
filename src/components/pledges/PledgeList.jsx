import { useState, useEffect, useCallback } from 'react'
import { useWeb3 } from '../../context/Web3Context.jsx'
import PledgeCard from './PledgeCard.jsx'

export default function PledgeList({ missionId, onFunded }) {
  const { instance } = useWeb3()
  const [pledges, setPledges] = useState([])
  const [loading, setLoading] = useState(false)

  const fetchPledges = useCallback(async () => {
    if (!instance) return
    setLoading(true)
    try {
      const result = await instance.getMissionPledges(missionId)
      setPledges(result.agencies.map((agency, i) => ({
        agency,
        bidAmount: result.bidAmounts[i],
        bidEth: window.Web3.utils.fromWei(result.bidAmounts[i].toString(), 'ether'),
        active: result.activeStatus[i],
      })))
    } catch (e) {
      console.error('fetchPledges error:', e)
    } finally {
      setLoading(false)
    }
  }, [instance, missionId])

  useEffect(() => { fetchPledges() }, [fetchPledges])

  if (loading) return <span className="loading loading-spinner loading-sm mt-2" />
  if (pledges.length === 0) return <p className="text-sm text-base-content/50 mt-2">No pledges yet.</p>

  return (
    <div className="mt-2">
      {pledges.map((p, i) => (
        <PledgeCard key={i} pledge={p} missionId={missionId} onSuccess={() => { fetchPledges(); onFunded?.() }} />
      ))}
    </div>
  )
}

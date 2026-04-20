import { useState } from 'react'
import { useWeb3 } from '../../context/Web3Context.jsx'
import { useMissions } from '../../hooks/useMissions.js'
import { STATUS } from '../../utils/constants.js'
import { sendTx } from '../../utils/txHelper.js'

function AgencyMissionRow({ mission, account, instance, refetch }) {
  const [loading, setLoading] = useState(false)

  async function handleDeliver() {
    await sendTx(
      instance.completeDelivery(mission.id, { from: account }),
      { onSuccess: refetch, setLoading, successMsg: 'Delivery marked!' }
    )
  }

  return (
    <div className="card bg-base-100 shadow-sm border border-base-200 mb-3">
      <div className="card-body p-4 gap-2">
        <div className="flex justify-between items-center">
          <h3 className="font-semibold">#{mission.id} — {mission.category}</h3>
          <span className="badge badge-warning">In Transit</span>
        </div>
        <div className="flex gap-4 text-sm text-base-content/60">
          <span>📍 {mission.region}</span>
          <span>💰 {parseFloat(mission.selectedBidEth).toFixed(4)} ETH bid</span>
        </div>
        <div className="mt-1">
          {mission.delivered ? (
            <span className="text-sm text-success font-medium">✓ Marked as delivered — awaiting donor approval</span>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={handleDeliver} disabled={loading}>
              {loading ? <span className="loading loading-spinner loading-xs" /> : 'Mark as Delivered'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function AgencyDashboard() {
  const { account, instance, user } = useWeb3()
  const { missions, loading, refetch } = useMissions()
  const repScore = user?.reputationScore ?? 0
  const myMissions = missions.filter(m => m.selectedAgency === account && m.status === STATUS.IN_TRANSIT)

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">🚚 Agency Dashboard</h2>

      <div className="card bg-base-100 shadow-sm border border-base-200 mb-6">
        <div className="card-body p-4 flex-row items-center justify-between flex-wrap gap-3">
          <div>
            <p className="text-sm text-base-content/50">Reputation Score</p>
            <p className="text-3xl font-bold">{repScore}</p>
          </div>
          {repScore < 40 && (
            <div className="alert alert-error py-2 text-sm max-w-xs">
              Score below 40 — pledge submission is disabled.
            </div>
          )}
        </div>
      </div>

      <h3 className="font-semibold mb-3">My Active Missions ({myMissions.length})</h3>
      {loading && <span className="loading loading-spinner loading-sm" />}
      {!loading && myMissions.length === 0 && (
        <p className="text-base-content/40 text-sm">No in-transit missions assigned to you.</p>
      )}
      {myMissions.map(m => (
        <AgencyMissionRow key={m.id} mission={m} account={account} instance={instance} refetch={refetch} />
      ))}
    </div>
  )
}

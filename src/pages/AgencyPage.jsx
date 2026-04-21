// Agency dashboard — shown only to registered Relief Agencies.
// Displays reputation score and lists missions currently assigned to this agency (IN_TRANSIT).
import { useState } from 'react'
import { Truck, MapPin, Coins, CheckCircle } from 'lucide-react'
import { useWeb3 } from '../lib/web3.jsx'
import { useMissions } from '../hooks/useMissions.js'
import { STATUS } from '../lib/constants.js'
import { sendTx } from '../lib/tx.js'

// Card for a single mission assigned to this agency.
// "Mark as Delivered" calls completeDelivery() which notifies the donor to approve.
const MissionRow = ({ mission, instance, refetch }) => {
  const [loading, setLoading] = useState(false)

  const handleDeliver = async () => {
    // completeDelivery sets mission.delivered = true on-chain — donor can then approve or dispute
    await sendTx(
      instance.completeDelivery(mission.id),
      { onSuccess: refetch, setLoading, successMsg: 'Delivery marked!' }
    )
  }

  return (
    <div className="card bg-base-100 shadow-sm border border-base-200 mb-3">
      <div className="card-body p-4 gap-2">
        <div className="flex justify-between items-start">
          <h3 className="font-semibold">{mission.category}</h3>
          <span className="badge badge-warning">In Transit</span>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-base-content/60">
          <span className="flex items-center gap-1"><MapPin size={13} />{mission.region}</span>
          <span className="flex items-center gap-1"><Coins size={13} />Bid: {parseFloat(mission.selectedBidEth).toFixed(4)} ETH</span>
          <span className="flex items-center gap-1">Mission ID: #{mission.id}</span>
        </div>
        <div className="mt-1">
          {mission.delivered ? (
            // Once delivered, the agency waits for the donor to approve — no further action needed here
            <span className="flex items-center gap-1 text-sm text-success font-medium">
              <CheckCircle size={14} />
              Marked as delivered — awaiting donor approval
            </span>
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

const AgencyPage = () => {
  const { account, instance, user } = useWeb3()
  const { missions, loading, refetch } = useMissions()
  const repScore = user?.reputationScore ?? 0

  // Only show missions where this agency was selected by a donor and is currently IN_TRANSIT
  const myMissions = missions.filter(m => m.selectedAgency === account && m.status === STATUS.IN_TRANSIT)

  return (
    <div>
      <h2 className="flex items-center gap-2 text-xl font-bold mb-4">
        <Truck size={20} />
        Agency Dashboard
      </h2>

      {/* Reputation score card — score below 40 blocks new pledge submissions (enforced by contract) */}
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
        <MissionRow key={m.id} mission={m} instance={instance} refetch={refetch} />
      ))}
    </div>
  )
}

export default AgencyPage

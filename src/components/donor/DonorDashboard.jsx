import { useState } from 'react'
import { useWeb3 } from '../../context/Web3Context.jsx'
import { useMissions } from '../../hooks/useMissions.js'
import { STATUS, STATUS_LABELS, STATUS_BADGE } from '../../utils/constants.js'
import { sendTx } from '../../utils/txHelper.js'
import PostMissionForm from '../missions/PostMissionForm.jsx'
import PledgeList from '../pledges/PledgeList.jsx'

function DonorMissionRow({ mission, account, instance, refetch }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleApprove() {
    await sendTx(
      instance.approveDelivery(mission.id, { from: account }),
      { onSuccess: refetch, setLoading, successMsg: 'Delivery approved! Payment released.' }
    )
  }

  async function handleDispute() {
    await sendTx(
      instance.disputeMission(mission.id, { from: account }),
      { onSuccess: refetch, setLoading, successMsg: 'Dispute raised.' }
    )
  }

  return (
    <div className="card bg-base-100 shadow-sm border border-base-200 mb-3">
      <div className="card-body p-4 gap-2">
        <div className="flex justify-between items-center">
          <h3 className="font-semibold">#{mission.id} — {mission.category}</h3>
          <div className="flex gap-2 items-center">
            <span className={`badge ${STATUS_BADGE[mission.status]}`}>{STATUS_LABELS[mission.status]}</span>
            <span className="text-sm text-base-content/60">{parseFloat(mission.maxBudgetEth).toFixed(4)} ETH max</span>
          </div>
        </div>
        <p className="text-sm text-base-content/50">📍 {mission.region}</p>

        {/* In Transit */}
        {mission.status === STATUS.IN_TRANSIT && (
          <div className="flex flex-wrap gap-2 items-center mt-1">
            <span className="badge badge-info">Funds in Escrow</span>
            {mission.delivered ? (
              <>
                <span className="text-sm text-success">Agency marked as delivered</span>
                <button className="btn btn-success btn-sm" onClick={handleApprove} disabled={loading}>
                  {loading ? <span className="loading loading-spinner loading-xs" /> : 'Approve Delivery'}
                </button>
                <button className="btn btn-error btn-sm" onClick={handleDispute} disabled={loading}>
                  Dispute
                </button>
              </>
            ) : (
              <span className="text-sm text-base-content/50">Waiting for agency to mark delivery…</span>
            )}
          </div>
        )}

        {/* Pending — show/hide pledges */}
        {mission.status === STATUS.PENDING && (
          <div className="mt-1">
            <button className="btn btn-ghost btn-xs" onClick={() => setOpen(v => !v)}>
              {open ? '▲ Hide Pledges' : '▼ View Pledges'}
            </button>
            {open && <PledgeList missionId={mission.id} onFunded={refetch} />}
          </div>
        )}
      </div>
    </div>
  )
}

export default function DonorDashboard() {
  const { account, instance, user } = useWeb3()
  const { missions, loading, refetch } = useMissions()
  const myMissions = missions.filter(m => m.donor === account)

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">💙 Donor Dashboard</h2>
        <span className="text-sm text-base-content/50">Reputation: {user?.reputationScore ?? '—'}</span>
      </div>

      <PostMissionForm onSuccess={refetch} />

      <h3 className="font-semibold mb-3">My Missions ({myMissions.length})</h3>
      {loading && <span className="loading loading-spinner loading-sm" />}
      {!loading && myMissions.length === 0 && (
        <p className="text-base-content/40 text-sm">You haven't posted any missions yet.</p>
      )}
      {myMissions.map(m => (
        <DonorMissionRow key={m.id} mission={m} account={account} instance={instance} refetch={refetch} />
      ))}
    </div>
  )
}

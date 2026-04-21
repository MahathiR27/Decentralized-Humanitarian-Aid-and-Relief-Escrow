// Donor dashboard — shown only to registered Donors.
// Contains three sections: post a new mission, view own missions, and manage pledges/delivery.
import { useState, useEffect, useCallback } from 'react'
import { ethers } from 'ethers'
import { Heart, MapPin, Coins, ChevronDown, ChevronUp, Clock, CheckCircle } from 'lucide-react'
import { useWeb3 } from '../lib/web3.jsx'
import { useMissions } from '../hooks/useMissions.js'
import { STATUS, STATUS_LABELS, STATUS_BADGE } from '../lib/constants.js'
import { sendTx } from '../lib/tx.js'

// Displays a single agency pledge and lets the donor fund the mission with that bid amount.
// Funding locks ETH in the contract escrow and sets the mission to IN_TRANSIT.
const PledgeCard = ({ pledge, missionId, onSuccess }) => {
  const { instance } = useWeb3()
  const [loading, setLoading] = useState(false)

  const handleFund = async () => {
    // { value: pledge.bidAmount } sends ETH along with the transaction — this is the escrow deposit
    await sendTx(
      instance.fundMission(missionId, pledge.agency, { value: pledge.bidAmount }),
      { onSuccess, setLoading, successMsg: 'Mission funded! Funds are in escrow.' }
    )
  }

  return (
    <div className="flex items-center justify-between bg-base-200 rounded-lg p-3 mb-2">
      <div>
        <p className="text-xs font-mono text-base-content/60">{pledge.agency}</p>
        <p className="font-semibold">{parseFloat(pledge.bidEth).toFixed(4)} ETH</p>
      </div>
      {pledge.active ? (
        <button className="btn btn-success btn-sm" onClick={handleFund} disabled={loading}>
          {loading ? <span className="loading loading-spinner loading-xs" /> : `Fund ${parseFloat(pledge.bidEth).toFixed(4)} ETH`}
        </button>
      ) : (
        // Inactive pledges are agencies that were penalised below rep 40 after pledging
        <span className="badge badge-ghost">Inactive</span>
      )}
    </div>
  )
}

// Fetches and displays all pledges for a specific mission.
// Only rendered when the donor expands the "View Pledges" panel on a PENDING mission.
const PledgeList = ({ missionId, onFunded }) => {
  const { instance } = useWeb3()
  const [pledges, setPledges] = useState([])
  const [loading, setLoading] = useState(false)

  const fetchPledges = useCallback(async () => {
    if (!instance) return
    setLoading(true)
    try {
      // getMissionPledges returns parallel arrays: agencies[], bidAmounts[], activeStatus[]
      const result = await instance.getMissionPledges(missionId)
      setPledges(result.agencies.map((agency, i) => ({
        agency,
        bidAmount: result.bidAmounts[i],                          // raw BigNumber — passed directly to fundMission
        bidEth: ethers.formatEther(result.bidAmounts[i]),         // human-readable string for display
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
        // onSuccess re-fetches pledges AND triggers useMissions refetch to update mission status
        <PledgeCard key={i} pledge={p} missionId={missionId} onSuccess={() => { fetchPledges(); onFunded?.() }} />
      ))}
    </div>
  )
}

// Form to post a new humanitarian mission on-chain.
// Budget is converted from ETH input to Wei (smallest unit) before sending to the contract.
const PostMissionForm = ({ onSuccess }) => {
  const { instance } = useWeb3()
  const [form, setForm] = useState({ category: '', region: '', budget: '' })
  const [loading, setLoading] = useState(false)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    const { category, region, budget } = form
    if (!category.trim() || !region.trim() || parseFloat(budget) <= 0) return

    // Contract expects budget in Wei — parseEther converts ETH string to BigNumber Wei
    const budgetWei = ethers.parseEther(budget)
    await sendTx(
      instance.postMission(category.trim(), budgetWei, region.trim()),
      {
        onSuccess: () => { setForm({ category: '', region: '', budget: '' }); onSuccess?.() },
        setLoading,
        successMsg: 'Mission posted!',
      }
    )
  }

  return (
    <div className="card bg-base-100 shadow-sm border border-base-200 mb-6">
      <div className="card-body p-4">
        <h3 className="font-semibold text-base">Post New Mission</h3>
        <form onSubmit={handleSubmit} className="flex flex-wrap gap-3 items-end">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-base-content/60">Category</span>
            <input className="input input-bordered input-sm w-36" value={form.category} onChange={e => set('category', e.target.value)} placeholder="Medical, Food…" required />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-base-content/60">Region</span>
            <input className="input input-bordered input-sm w-36" value={form.region} onChange={e => set('region', e.target.value)} placeholder="East Africa…" required />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-base-content/60">Max Budget (ETH)</span>
            <input className="input input-bordered input-sm w-28" type="number" min="0.001" step="0.001" value={form.budget} onChange={e => set('budget', e.target.value)} placeholder="1.5" required />
          </div>
          <button className="btn btn-primary btn-sm" type="submit" disabled={loading}>
            {loading ? <span className="loading loading-spinner loading-xs" /> : 'Post Mission'}
          </button>
        </form>
      </div>
    </div>
  )
}

// Card for a single mission owned by this donor.
// Behaviour changes based on mission status: PENDING shows pledge list, IN_TRANSIT shows delivery controls.
const MissionRow = ({ mission, instance, refetch }) => {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [pledgeCount, setPledgeCount] = useState(null) // null = not yet loaded

  // Pre-fetch pledge count for PENDING missions so the badge shows without expanding the list
  useEffect(() => {
    if (!instance || mission.status !== STATUS.PENDING) return
    instance.getMissionPledges(mission.id).then(r => setPledgeCount(r.agencies.length)).catch(() => {})
  }, [instance, mission.id, mission.status])

  // Approving releases the escrowed ETH to the agency (minus platform fee)
  const handleApprove = async () => {
    await sendTx(
      instance.approveDelivery(mission.id),
      { onSuccess: refetch, setLoading, successMsg: 'Delivery approved! Payment released.' }
    )
  }

  // Disputing locks funds and escalates to the UN Arbiter to resolve
  const handleDispute = async () => {
    await sendTx(
      instance.disputeMission(mission.id),
      { onSuccess: refetch, setLoading, successMsg: 'Dispute raised.' }
    )
  }

  return (
    <div className="card bg-base-100 shadow-sm border border-base-200 mb-3">
      <div className="card-body p-4 gap-2">
        <div className="flex justify-between items-start">
          <h3 className="font-semibold">{mission.category}</h3>
          <span className={`badge ${STATUS_BADGE[mission.status]}`}>{STATUS_LABELS[mission.status]}</span>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-base-content/60">
          <span className="flex items-center gap-1"><MapPin size={13} />{mission.region}</span>
          <span className="flex items-center gap-1"><Coins size={13} />Max Budget: {parseFloat(mission.maxBudgetEth).toFixed(4)} ETH</span>
          <span className="flex items-center gap-1">Mission ID: #{mission.id}</span>
        </div>

        {/* IN_TRANSIT: mission is funded, waiting for agency to mark delivery */}
        {mission.status === STATUS.IN_TRANSIT && (
          <div className="mt-2 pt-2 border-t border-base-200">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-sm text-base-content/60">
                <span className="badge badge-info badge-sm">Funds in Escrow</span>
                {mission.delivered ? (
                  <span className="flex items-center gap-1 text-success">
                    <CheckCircle size={13} /> Agency marked as delivered
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <Clock size={13} /> Waiting for agency to mark delivery
                  </span>
                )}
              </div>
              {/* Approve/Dispute only available after agency calls completeDelivery() */}
              {mission.delivered && (
                <div className="flex gap-2">
                  <button className="btn btn-success btn-sm" onClick={handleApprove} disabled={loading}>
                    {loading ? <span className="loading loading-spinner loading-xs" /> : 'Approve'}
                  </button>
                  <button className="btn btn-outline btn-error btn-sm" onClick={handleDispute} disabled={loading}>
                    Dispute
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PENDING: show pledge list toggle with live count badge */}
        {mission.status === STATUS.PENDING && (
          <div className="mt-1">
            <button
              className="btn btn-ghost btn-xs flex items-center gap-1"
              onClick={() => setOpen(v => !v)}
            >
              {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              {open ? 'Hide Pledges' : 'View Pledges'}
              {pledgeCount !== null && pledgeCount > 0 && (
                <span className="badge badge-primary badge-sm">{pledgeCount}</span>
              )}
              {pledgeCount === 0 && (
                <span className="text-base-content/40 text-xs">No pledges yet</span>
              )}
            </button>
            {open && <PledgeList missionId={mission.id} onFunded={refetch} />}
          </div>
        )}
      </div>
    </div>
  )
}

const DonorPage = () => {
  const { account, instance } = useWeb3()
  const { missions, loading, refetch } = useMissions()

  // Filter the global mission list to only show missions this donor posted
  const myMissions = missions.filter(m => m.donor === account)

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Heart size={20} />
          Donor Dashboard
        </h2>
      </div>

      <PostMissionForm onSuccess={refetch} />

      <h3 className="font-semibold mb-3">My Missions ({myMissions.length})</h3>
      {loading && <span className="loading loading-spinner loading-sm" />}
      {!loading && myMissions.length === 0 && (
        <p className="text-base-content/40 text-sm">You haven't posted any missions yet.</p>
      )}
      {myMissions.map(m => (
        <MissionRow key={m.id} mission={m} instance={instance} refetch={refetch} />
      ))}
    </div>
  )
}

export default DonorPage

// UN Arbiter panel — shown only to the deployer address (set as unArbiter in contract constructor).
// Two responsibilities: withdraw accumulated platform fees, and resolve disputed missions.
import { useState, useEffect, useCallback } from 'react'
import { Scale, Landmark, MapPin, Coins } from 'lucide-react'
import { ethers } from 'ethers'
import { useWeb3 } from '../lib/web3.jsx'
import { useMissions } from '../hooks/useMissions.js'
import { STATUS } from '../lib/constants.js'
import { sendTx } from '../lib/tx.js'

// Displays the total platform fees held in the contract and lets the arbiter withdraw them.
// Fees are collected by _processPayout: 2% for bids < 2 ETH, 1% for bids >= 2 ETH.
const Treasury = ({ instance }) => {
  const [totalFees, setTotalFees] = useState(null)
  const [loading, setLoading] = useState(false)

  const fetchFees = useCallback(async () => {
    if (!instance) return
    try {
      // totalFees() is a public state variable — returns accumulated fees in Wei
      const fees = await instance.totalFees()
      setTotalFees(ethers.formatEther(fees))
    } catch (e) { console.error(e) }
  }, [instance])

  useEffect(() => { fetchFees() }, [fetchFees])

  const handleWithdraw = async () => {
    // unWithdraw() sends all accumulated fees to the arbiter address and resets totalFees to 0
    await sendTx(
      instance.unWithdraw(),
      { onSuccess: fetchFees, setLoading, successMsg: 'Fees withdrawn!' }
    )
  }

  return (
    <div className="card bg-base-100 shadow-sm border border-base-200 mb-6">
      <div className="card-body p-4">
        <h3 className="flex items-center gap-2 font-semibold mb-3">
          <Landmark size={16} />
          Treasury
        </h3>
        <div className="stats shadow-none border border-base-200">
          <div className="stat">
            <div className="stat-title">Total Operational Fees Collected</div>
            <div className="stat-value text-2xl">
              {totalFees !== null ? `${parseFloat(totalFees).toFixed(6)} ETH` : '…'}
            </div>
          </div>
        </div>
        <button
          className="btn btn-primary btn-sm mt-3 w-fit"
          onClick={handleWithdraw}
          disabled={loading || !totalFees || parseFloat(totalFees) === 0}
        >
          {loading ? <span className="loading loading-spinner loading-xs" /> : 'Withdraw Fees'}
        </button>
      </div>
    </div>
  )
}

// Card for a single disputed mission with two resolution outcomes.
const DisputedRow = ({ mission, instance, refetch }) => {
  const [loading, setLoading] = useState(false)

  // agencyFault=true → refund donor + penalise agency reputation (-30)
  // agencyFault=false → pay agency + false alarm (no reputation change)
  const resolve = async (agencyFault) => {
    await sendTx(
      instance.resolveDispute(mission.id, agencyFault),
      { onSuccess: refetch, setLoading, successMsg: 'Dispute resolved.' }
    )
  }

  return (
    <div className="card bg-base-100 shadow-sm border border-error/30 mb-3">
      <div className="card-body p-4 gap-2">
        <div className="flex justify-between items-start">
          <h3 className="font-semibold">{mission.category}</h3>
          <span className="badge badge-error">Disputed</span>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-base-content/60">
          <span className="flex items-center gap-1"><MapPin size={13} />{mission.region}</span>
          <span className="flex items-center gap-1"><Coins size={13} />Bid: {parseFloat(mission.selectedBidEth).toFixed(4)} ETH</span>
          <span className="flex items-center gap-1">Mission ID: #{mission.id}</span>
          <span className="flex items-center gap-1">Donor: {mission.donor.slice(0, 8)}…</span>
          <span className="flex items-center gap-1">Agency: {mission.selectedAgency.slice(0, 8)}…</span>
        </div>
        <div className="flex gap-2 mt-1 flex-wrap">
          {/* Outcome A: agency at fault — donor gets refund, agency reputation penalised */}
          <button className="btn btn-error btn-sm" onClick={() => resolve(true)} disabled={loading}>
            Refund Donor
          </button>
          {/* Outcome B: false alarm — agency gets paid, mission closes normally */}
          <button className="btn btn-success btn-sm" onClick={() => resolve(false)} disabled={loading}>
            Pay Agency
          </button>
        </div>
      </div>
    </div>
  )
}

const ArbiterPage = () => {
  const { instance } = useWeb3()
  const { missions, loading, refetch } = useMissions()

  // Filter global missions to only show those in DISPUTED status
  const disputed = missions.filter(m => m.status === STATUS.DISPUTED)

  return (
    <div>
      <h2 className="flex items-center gap-2 text-xl font-bold mb-4">
        <Scale size={20} />
        UN Arbiter Panel
      </h2>
      <Treasury instance={instance} />

      <div className="flex justify-between items-center mb-3">
        <h3 className="font-semibold">Disputed Missions</h3>
        {disputed.length > 0 && <span className="badge badge-error">{disputed.length}</span>}
      </div>
      {loading && <span className="loading loading-spinner loading-sm" />}
      {!loading && disputed.length === 0 && (
        <p className="text-base-content/40 text-sm">No disputed missions at this time.</p>
      )}
      {disputed.map(m => (
        <DisputedRow key={m.id} mission={m} instance={instance} refetch={refetch} />
      ))}
    </div>
  )
}

export default ArbiterPage

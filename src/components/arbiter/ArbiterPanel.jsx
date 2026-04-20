import { useState, useEffect, useCallback } from 'react'
import { useWeb3 } from '../../context/Web3Context.jsx'
import { useMissions } from '../../hooks/useMissions.js'
import { STATUS } from '../../utils/constants.js'
import { sendTx } from '../../utils/txHelper.js'

function Treasury({ account, instance }) {
  const [totalFees, setTotalFees] = useState(null)
  const [loading, setLoading] = useState(false)

  const fetchFees = useCallback(async () => {
    if (!instance) return
    try {
      const fees = await instance.totalFees()
      setTotalFees(window.Web3.utils.fromWei(fees.toString(), 'ether'))
    } catch (e) { console.error(e) }
  }, [instance])

  useEffect(() => { fetchFees() }, [fetchFees])

  async function handleWithdraw() {
    await sendTx(
      instance.unWithdraw({ from: account }),
      { onSuccess: fetchFees, setLoading, successMsg: 'Fees withdrawn!' }
    )
  }

  return (
    <div className="card bg-base-100 shadow-sm border border-base-200 mb-6">
      <div className="card-body p-4">
        <h3 className="font-semibold mb-3">🏦 Treasury</h3>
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

function DisputedRow({ mission, account, instance, refetch }) {
  const [loading, setLoading] = useState(false)

  async function resolve(agencyFault) {
    await sendTx(
      instance.resolveDispute(mission.id, agencyFault, { from: account }),
      { onSuccess: refetch, setLoading, successMsg: 'Dispute resolved.' }
    )
  }

  return (
    <div className="card bg-base-100 shadow-sm border border-error/30 mb-3">
      <div className="card-body p-4 gap-2">
        <div className="flex justify-between items-center">
          <h3 className="font-semibold">#{mission.id} — {mission.category}</h3>
          <span className="badge badge-error">Disputed</span>
        </div>
        <div className="flex gap-4 text-sm text-base-content/60">
          <span>📍 {mission.region}</span>
          <span>💰 {parseFloat(mission.selectedBidEth).toFixed(4)} ETH</span>
        </div>
        <div className="text-xs text-base-content/40 font-mono">
          Donor: {mission.donor} · Agency: {mission.selectedAgency}
        </div>
        <div className="flex gap-2 mt-1 flex-wrap">
          <button className="btn btn-error btn-sm" onClick={() => resolve(true)} disabled={loading}>
            Outcome A — Refund Donor / Penalize Agency
          </button>
          <button className="btn btn-success btn-sm" onClick={() => resolve(false)} disabled={loading}>
            Outcome B — Pay Agency / False Alarm
          </button>
        </div>
      </div>
    </div>
  )
}

export default function ArbiterPanel() {
  const { account, instance } = useWeb3()
  const { missions, loading, refetch } = useMissions()
  const disputed = missions.filter(m => m.status === STATUS.DISPUTED)

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">⚖️ UN Arbiter Panel</h2>
      <Treasury account={account} instance={instance} />

      <div className="flex justify-between items-center mb-3">
        <h3 className="font-semibold">Disputed Missions</h3>
        {disputed.length > 0 && <span className="badge badge-error">{disputed.length}</span>}
      </div>
      {loading && <span className="loading loading-spinner loading-sm" />}
      {!loading && disputed.length === 0 && (
        <p className="text-base-content/40 text-sm">No disputed missions at this time.</p>
      )}
      {disputed.map(m => (
        <DisputedRow key={m.id} mission={m} account={account} instance={instance} refetch={refetch} />
      ))}
    </div>
  )
}

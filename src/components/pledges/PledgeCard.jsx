import { useState } from 'react'
import { useWeb3 } from '../../context/Web3Context.jsx'
import { sendTx } from '../../utils/txHelper.js'

export default function PledgeCard({ pledge, missionId, onSuccess }) {
  const { account, instance } = useWeb3()
  const [loading, setLoading] = useState(false)

  async function handleFund() {
    await sendTx(
      instance.fundMission(missionId, pledge.agency, { from: account, value: pledge.bidAmount.toString() }),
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
        <span className="badge badge-ghost">Inactive</span>
      )}
    </div>
  )
}

import { useState } from 'react'
import { useWeb3 } from '../../context/Web3Context.jsx'
import { sendTx } from '../../utils/txHelper.js'

export default function SubmitPledgeForm({ missionId, maxBudgetEth, reputationScore, onSuccess }) {
  const { account, instance } = useWeb3()
  const [bid, setBid] = useState('')
  const [loading, setLoading] = useState(false)

  if (reputationScore < 40) {
    return (
      <div className="alert alert-error mt-2 py-2 text-sm">
        Reputation ({reputationScore}) is below 40 — pledging disabled.
      </div>
    )
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!bid || parseFloat(bid) <= 0) return
    if (parseFloat(bid) > parseFloat(maxBudgetEth)) {
      alert(`Bid cannot exceed max budget of ${maxBudgetEth} ETH.`)
      return
    }
    const bidWei = window.Web3.utils.toWei(bid, 'ether')
    await sendTx(
      instance.submitPledge(missionId, bidWei, { from: account }),
      { onSuccess: () => { setBid(''); onSuccess?.() }, setLoading, successMsg: 'Pledge submitted!' }
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 mt-3 items-end">
      <label className="form-control">
        <span className="label-text text-xs">Your Bid (ETH, max {parseFloat(maxBudgetEth).toFixed(4)})</span>
        <input
          className="input input-bordered input-sm w-36"
          type="number" min="0.001" step="0.001"
          value={bid}
          onChange={e => setBid(e.target.value)}
          placeholder="0.5"
          required
        />
      </label>
      <button className="btn btn-primary btn-sm" type="submit" disabled={loading}>
        {loading ? <span className="loading loading-spinner loading-xs" /> : 'Submit Pledge'}
      </button>
    </form>
  )
}

// Bid submission form for Relief Agencies on PENDING missions.
// Checks two conditions before allowing submission:
//   1. Agency reputation must be >= 40 (contract enforces this too, but we show a friendly message)
//   2. Agency must not have already pledged on this mission (prevents revert error from contract)
import { useState, useEffect } from 'react'
import { ethers } from 'ethers'
import { useWeb3 } from '../lib/web3.jsx'
import { sendTx } from '../lib/tx.js'

const SubmitPledgeForm = ({ missionId, maxBudgetEth, reputationScore, onSuccess }) => {
  const { instance, account } = useWeb3()
  const [bid, setBid] = useState('')
  const [loading, setLoading] = useState(false)
  const [alreadyPledged, setAlreadyPledged] = useState(false)

  // On mount, check if this account already appears in the mission's pledge list.
  // Showing a message is better UX than letting the contract revert with a cryptic error.
  useEffect(() => {
    if (!instance || !account) return
    instance.getMissionPledges(missionId).then(result => {
      const pledged = result.agencies.some(a => a.toLowerCase() === account.toLowerCase())
      setAlreadyPledged(pledged)
    }).catch(() => {})
  }, [instance, account, missionId])

  // Contract rejects bids from agencies with reputation < 40
  if (reputationScore < 40) {
    return (
      <div className="alert alert-error mt-2 py-2 text-sm">
        Reputation ({reputationScore}) is below 40 — pledging disabled.
      </div>
    )
  }

  if (alreadyPledged) {
    return (
      <div className="alert alert-info mt-2 py-2 text-sm">
        You have already submitted a pledge for this mission.
      </div>
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!bid || parseFloat(bid) <= 0) return

    // Client-side guard — contract also enforces this, but gives a better message here
    if (parseFloat(bid) > parseFloat(maxBudgetEth)) {
      alert(`Bid cannot exceed max budget of ${maxBudgetEth} ETH.`)
      return
    }

    // Contract expects bid in Wei — parseEther converts ETH string to BigNumber Wei
    const bidWei = ethers.parseEther(bid)
    await sendTx(
      instance.submitPledge(missionId, bidWei),
      { onSuccess: () => { setBid(''); onSuccess?.() }, setLoading, successMsg: 'Pledge submitted!' }
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 mt-3 items-end">
      <div className="flex flex-col gap-1">
        <span className="text-xs text-base-content/60">Your Bid (ETH, max {parseFloat(maxBudgetEth).toFixed(4)})</span>
        <input
          className="input input-bordered input-sm w-36"
          type="number" min="0.001" step="0.001"
          value={bid}
          onChange={e => setBid(e.target.value)}
          placeholder="0.5"
          required
        />
      </div>
      <button className="btn btn-primary btn-sm" type="submit" disabled={loading}>
        {loading ? <span className="loading loading-spinner loading-xs" /> : 'Submit Pledge'}
      </button>
    </form>
  )
}

export default SubmitPledgeForm

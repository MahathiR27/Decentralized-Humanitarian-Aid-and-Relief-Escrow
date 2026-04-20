import { useState } from 'react'
import { useWeb3 } from '../../context/Web3Context.jsx'
import { sendTx } from '../../utils/txHelper.js'

export default function PostMissionForm({ onSuccess }) {
  const { account, instance } = useWeb3()
  const [form, setForm] = useState({ category: '', region: '', budget: '' })
  const [loading, setLoading] = useState(false)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e) {
    e.preventDefault()
    const { category, region, budget } = form
    if (!category.trim() || !region.trim() || parseFloat(budget) <= 0) return
    const budgetWei = window.Web3.utils.toWei(budget, 'ether')
    await sendTx(
      instance.postMission(category.trim(), budgetWei, region.trim(), { from: account }),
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
          <label className="form-control">
            <span className="label-text text-xs">Category</span>
            <input className="input input-bordered input-sm w-36" value={form.category} onChange={e => set('category', e.target.value)} placeholder="Medical, Food…" required />
          </label>
          <label className="form-control">
            <span className="label-text text-xs">Region</span>
            <input className="input input-bordered input-sm w-36" value={form.region} onChange={e => set('region', e.target.value)} placeholder="East Africa…" required />
          </label>
          <label className="form-control">
            <span className="label-text text-xs">Max Budget (ETH)</span>
            <input className="input input-bordered input-sm w-28" type="number" min="0.001" step="0.001" value={form.budget} onChange={e => set('budget', e.target.value)} placeholder="1.5" required />
          </label>
          <button className="btn btn-primary btn-sm" type="submit" disabled={loading}>
            {loading ? <span className="loading loading-spinner loading-xs" /> : 'Post Mission'}
          </button>
        </form>
      </div>
    </div>
  )
}

import { useState, useMemo } from 'react'
import { useWeb3 } from '../../context/Web3Context.jsx'
import { useMissions } from '../../hooks/useMissions.js'
import { STATUS } from '../../utils/constants.js'
import MissionCard from './MissionCard.jsx'

export default function MissionFeed() {
  const { user } = useWeb3()
  const { missions, loading, refetch } = useMissions()
  const [filterCategory, setFilterCategory] = useState('All')
  const [filterRegion, setFilterRegion] = useState('All')

  const pending = missions.filter(m => m.status === STATUS.PENDING)
  const categories = useMemo(() => ['All', ...new Set(pending.map(m => m.category))], [pending])
  const regions = useMemo(() => ['All', ...new Set(pending.map(m => m.region))], [pending])

  const filtered = useMemo(() =>
    pending
      .filter(m => filterCategory === 'All' || m.category === filterCategory)
      .filter(m => filterRegion === 'All' || m.region === filterRegion)
      .sort((a, b) => parseFloat(b.maxBudgetEth) - parseFloat(a.maxBudgetEth))
  , [pending, filterCategory, filterRegion])

  return (
    <div className="mt-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">🌐 Global Relief Mission Feed</h2>
        {loading && <span className="loading loading-spinner loading-sm" />}
      </div>

      <div className="flex gap-3 mb-4 flex-wrap">
        <select className="select select-bordered select-sm" value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
          {categories.map(c => <option key={c}>{c}</option>)}
        </select>
        <select className="select select-bordered select-sm" value={filterRegion} onChange={e => setFilterRegion(e.target.value)}>
          {regions.map(r => <option key={r}>{r}</option>)}
        </select>
        <span className="text-sm text-base-content/50 self-center">
          Sorted by highest budget · {filtered.length} mission{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      {!loading && filtered.length === 0 && (
        <div className="text-center text-base-content/40 py-8">No pending missions found.</div>
      )}

      {filtered.map(m => (
        <MissionCard key={m.id} mission={m} userRole={user?.role} user={user} refetch={refetch} />
      ))}
    </div>
  )
}

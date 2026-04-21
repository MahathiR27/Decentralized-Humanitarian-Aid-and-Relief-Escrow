// Global mission feed — visible to all registered users below their role dashboard.
// Shows all PENDING missions. Agencies see a pledge submission form inline on each card.
// Donors and Arbiters see it read-only (they manage missions from their own dashboards).
import { useState, useMemo } from 'react'
import { Radio, MapPin, Coins } from 'lucide-react'
import { useWeb3 } from '../lib/web3.jsx'
import { useMissions } from '../hooks/useMissions.js'
import { ROLES, STATUS, STATUS_LABELS, STATUS_BADGE } from '../lib/constants.js'
import SubmitPledgeForm from './SubmitPledgeForm.jsx'

// Single mission card in the feed.
// Conditionally renders SubmitPledgeForm for agencies on PENDING missions only.
const MissionCard = ({ mission, userRole, user, refetch }) => (
  <div className="card bg-base-100 shadow-sm border border-base-200 mb-3">
    <div className="card-body p-4 gap-2">
      <div className="flex justify-between items-start">
        <h3 className="font-semibold">{mission.category}</h3>
        <span className={`badge ${STATUS_BADGE[mission.status]}`}>
          {STATUS_LABELS[mission.status]}
        </span>
      </div>
      <div className="flex flex-wrap gap-4 text-sm text-base-content/60">
        <span className="flex items-center gap-1"><MapPin size={13} />{mission.region}</span>
        <span className="flex items-center gap-1"><Coins size={13} />Max Budget: {parseFloat(mission.maxBudgetEth).toFixed(4)} ETH</span>
        <span className="flex items-center gap-1">Mission ID: #{mission.id}</span>
        <span className="flex items-center gap-1">Donor: {mission.donor.slice(0, 8)}…</span>
      </div>

      {/* Pledge form only shown to agencies with an active session on PENDING missions */}
      {userRole === ROLES.RELIEF_AGENCY && mission.status === STATUS.PENDING && user && (
        <SubmitPledgeForm
          missionId={mission.id}
          maxBudgetEth={mission.maxBudgetEth}
          reputationScore={user.reputationScore}
          onSuccess={refetch}
        />
      )}
    </div>
  </div>
)

const MissionFeed = () => {
  const { user } = useWeb3()
  const { missions, loading, refetch } = useMissions()
  const [filterCategory, setFilterCategory] = useState('All')
  const [filterRegion, setFilterRegion] = useState('All')

  // Feed only shows PENDING missions — funded/resolved missions are managed per-role
  const pending = missions.filter(m => m.status === STATUS.PENDING)

  // Build filter options dynamically from current mission data
  const categories = useMemo(() => ['All', ...new Set(pending.map(m => m.category))], [pending])
  const regions = useMemo(() => ['All', ...new Set(pending.map(m => m.region))], [pending])

  // Apply both filters and sort by highest budget so best-funded missions appear first
  const filtered = useMemo(() =>
    pending
      .filter(m => filterCategory === 'All' || m.category === filterCategory)
      .filter(m => filterRegion === 'All' || m.region === filterRegion)
      .sort((a, b) => parseFloat(b.maxBudgetEth) - parseFloat(a.maxBudgetEth))
  , [pending, filterCategory, filterRegion])

  return (
    <div className="mt-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Radio size={20} />
          Global Relief Mission Feed
        </h2>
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

export default MissionFeed

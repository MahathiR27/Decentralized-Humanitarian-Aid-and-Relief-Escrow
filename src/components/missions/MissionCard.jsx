import { ROLES, STATUS, STATUS_LABELS, STATUS_BADGE } from '../../utils/constants.js'
import SubmitPledgeForm from '../pledges/SubmitPledgeForm.jsx'

export default function MissionCard({ mission, userRole, user, refetch }) {
  return (
    <div className="card bg-base-100 shadow-sm border border-base-200 mb-3">
      <div className="card-body p-4 gap-2">
        <div className="flex justify-between items-start">
          <h3 className="font-semibold">#{mission.id} — {mission.category}</h3>
          <span className={`badge ${STATUS_BADGE[mission.status]}`}>
            {STATUS_LABELS[mission.status]}
          </span>
        </div>
        <div className="flex gap-4 text-sm text-base-content/60">
          <span>📍 {mission.region}</span>
          <span>💰 Max {parseFloat(mission.maxBudgetEth).toFixed(4)} ETH</span>
          <span className="font-mono text-xs">Donor: {mission.donor.slice(0, 8)}…</span>
        </div>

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
}

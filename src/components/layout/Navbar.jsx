import { useWeb3 } from '../../context/Web3Context.jsx'
import { ROLE_LABELS } from '../../utils/constants.js'

export default function Navbar() {
  const { account, user } = useWeb3()

  return (
    <div className="navbar bg-primary text-primary-content shadow-md px-4">
      <div className="flex-1">
        <span className="text-lg font-bold">🌍 Humanitarian Aid Escrow</span>
      </div>
      {account && (
        <div className="flex-none flex items-center gap-3 text-sm">
          {user?.isRegistered && (
            <span className="badge badge-outline text-primary-content border-primary-content">
              {user.name} — {ROLE_LABELS[user.role]}
            </span>
          )}
          <span className="opacity-75 font-mono">
            {account.slice(0, 6)}…{account.slice(-4)}
          </span>
        </div>
      )}
    </div>
  )
}

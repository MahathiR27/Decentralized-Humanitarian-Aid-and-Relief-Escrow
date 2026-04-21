// Top navigation bar — always visible. Shows app name, connected user's name, role badge, and wallet address.
// No navigation links needed since the app shows one page at a time based on role.
import { Globe } from 'lucide-react'
import { useWeb3 } from '../lib/web3.jsx'
import { ROLE_LABELS } from '../lib/constants.js'

const Navbar = () => {
  const { account, user } = useWeb3()

  return (
    <div className="navbar bg-base-100 border-b border-base-200 px-6 min-h-14">
      <div className="flex-1">
        <span className="flex items-center gap-2 font-bold text-base">
          <Globe size={18} className="text-primary" />
          Humanitarian Aid Escrow
        </span>
      </div>

      {/* Only shown after MetaMask is connected */}
      {account && (
        <div className="flex items-center gap-3">
          {/* user.name and role are read from the on-chain user struct after registration */}
          {user?.isRegistered && (
            <>
              <span className="text-sm font-medium">{user.name}</span>
              <span className="badge badge-primary badge-sm">{ROLE_LABELS[user.role]}</span>
            </>
          )}
          {/* Truncated address: first 6 + last 4 chars for readability */}
          <div className="bg-base-200 rounded-lg px-3 py-1 font-mono text-xs text-base-content/60">
            {account.slice(0, 6)}…{account.slice(-4)}
          </div>
        </div>
      )}
    </div>
  )
}

export default Navbar

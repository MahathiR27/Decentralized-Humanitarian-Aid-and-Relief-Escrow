import { useWeb3 } from './context/Web3Context.jsx'
import { ROLES } from './utils/constants.js'
import Navbar from './components/layout/Navbar.jsx'
import ConnectWallet from './components/auth/ConnectWallet.jsx'
import RegisterForm from './components/auth/RegisterForm.jsx'
import MissionFeed from './components/missions/MissionFeed.jsx'
import DonorDashboard from './components/donor/DonorDashboard.jsx'
import AgencyDashboard from './components/agency/AgencyDashboard.jsx'
import ArbiterPanel from './components/arbiter/ArbiterPanel.jsx'

function Dashboard({ role }) {
  if (role === ROLES.UN_ARBITER) return <ArbiterPanel />
  if (role === ROLES.DONOR) return <DonorDashboard />
  if (role === ROLES.RELIEF_AGENCY) return <AgencyDashboard />
  return null
}

export default function App() {
  const { account, user, connecting } = useWeb3()

  const showFeed = account && user?.isRegistered
  const showDashboard = showFeed

  return (
    <div data-theme="forest" className="min-h-screen bg-base-200">
      <Navbar />

      {!account && <div className="container mx-auto px-4"><ConnectWallet /></div>}

      {account && connecting && (
        <div className="flex justify-center py-20">
          <span className="loading loading-spinner loading-lg" />
        </div>
      )}

      {account && !connecting && !user?.isRegistered && <div className="container mx-auto px-4"><RegisterForm /></div>}

      {showDashboard && (
        <div className="container mx-auto px-4 py-6 max-w-4xl">
          <Dashboard role={user.role} />
          <div className="divider" />
          <MissionFeed />
        </div>
      )}
    </div>
  )
}

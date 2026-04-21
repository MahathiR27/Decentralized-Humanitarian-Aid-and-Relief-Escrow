// Root component. Controls which screen is shown based on wallet + registration state.
// Routing is role-based — no react-router needed since there is only one page per role.
import { useWeb3 } from './lib/web3.jsx'
import { ROLES } from './lib/constants.js'
import Navbar from './components/Navbar.jsx'
import ConnectWallet from './pages/ConnectWallet.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import MissionFeed from './components/MissionFeed.jsx'
import DonorPage from './pages/DonorPage.jsx'
import AgencyPage from './pages/AgencyPage.jsx'
import ArbiterPage from './pages/ArbiterPage.jsx'

// Selects the correct dashboard based on the user's on-chain role.
const Dashboard = ({ role }) => {
  if (role === ROLES.UN_ARBITER) return <ArbiterPage />
  if (role === ROLES.DONOR) return <DonorPage />
  if (role === ROLES.RELIEF_AGENCY) return <AgencyPage />
  return null
}

const App = () => {
  const { account, user, connecting } = useWeb3()

  // Only show the dashboard once the wallet is connected AND the address is registered on-chain.
  const showDashboard = account && user?.isRegistered

  return (
    <div data-theme="forest" className="min-h-screen bg-base-200">
      <Navbar />

      {/* Step 1: No wallet connected — prompt user to connect MetaMask */}
      {!account && (
        <div className="container mx-auto px-4">
          <ConnectWallet />
        </div>
      )}

      {/* Step 2: Wallet connected but still loading user data from chain */}
      {account && connecting && (
        <div className="flex justify-center py-20">
          <span className="loading loading-spinner loading-lg" />
        </div>
      )}

      {/* Step 3: Connected but address not registered — show registration form */}
      {account && !connecting && !user?.isRegistered && (
        <div className="container mx-auto px-4">
          <RegisterPage />
        </div>
      )}

      {/* Step 4: Fully authenticated — show role dashboard + global mission feed */}
      {showDashboard && (
        <div className="container mx-auto px-4 py-6 max-w-4xl">
          <Dashboard role={user.role} />
          <div className="divider" />
          {/* MissionFeed is shown to all roles — agencies use it to submit pledges */}
          <MissionFeed />
        </div>
      )}
    </div>
  )
}

export default App

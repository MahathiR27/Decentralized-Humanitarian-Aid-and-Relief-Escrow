// Shown after MetaMask connects if the address is not yet registered on-chain.
// After success, refreshUser() re-reads the user struct and App.jsx transitions to the dashboard.
import { useState } from 'react'
import { useWeb3 } from '../lib/web3.jsx'
import { ROLES } from '../lib/constants.js'
import { sendTx } from '../lib/tx.js'

const RegisterPage = () => {
  const { account, instance, refreshUser } = useWeb3()
  const [name, setName] = useState('')
  const [role, setRole] = useState(String(ROLES.DONOR))
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    // registerUser writes to the contract — MetaMask will prompt for confirmation
    await sendTx(
      instance.registerUser(name.trim(), Number(role)),
      { onSuccess: refreshUser, setLoading, successMsg: 'Registered successfully!' }
    )
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <div className="card w-full max-w-sm shadow-xl bg-base-100">
        <div className="card-body">
          <h2 className="card-title text-2xl justify-center">Register Account</h2>
          {/* Display connected wallet so the user knows which account is being registered */}
          <p className="text-xs text-center text-base-content/50 font-mono">{account}</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3 mt-2">
            <label className="form-control">
              <span className="label-text mb-1">Name</span>
              <input
                className="input input-bordered w-full"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Your name"
                required
              />
            </label>

            <label className="form-control">
              <span className="label-text mb-1">Role</span>
              <select className="select select-bordered w-full" value={role} onChange={e => setRole(e.target.value)}>
                {/* UN_ARBITER is not selectable — assigned only to the deployer address by the contract constructor */}
                <option value={String(ROLES.DONOR)}>Donor</option>
                <option value={String(ROLES.RELIEF_AGENCY)}>Relief Agency</option>
              </select>
              {Number(role) === ROLES.RELIEF_AGENCY && (
                <span className="label-text-alt mt-1 text-info">Starts with reputation score of 100</span>
              )}
            </label>

            <button className="btn btn-primary w-full mt-1" type="submit" disabled={loading}>
              {loading ? <span className="loading loading-spinner" /> : 'Register'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default RegisterPage

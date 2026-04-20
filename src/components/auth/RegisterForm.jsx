import { useState } from 'react'
import { useWeb3 } from '../../context/Web3Context.jsx'
import { ROLES } from '../../utils/constants.js'
import { sendTx } from '../../utils/txHelper.js'

export default function RegisterForm() {
  const { account, instance, refreshUser } = useWeb3()
  const [name, setName] = useState('')
  const [role, setRole] = useState(String(ROLES.DONOR))
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) return
    await sendTx(
      instance.registerUser(name.trim(), Number(role), { from: account }),
      { onSuccess: refreshUser, setLoading, successMsg: 'Registered successfully!' }
    )
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <div className="card w-full max-w-sm shadow-xl bg-base-100">
        <div className="card-body">
          <h2 className="card-title text-2xl justify-center">Register Account</h2>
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

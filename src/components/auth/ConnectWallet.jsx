import { useWeb3 } from '../../context/Web3Context.jsx'

export default function ConnectWallet() {
  const { connect, connecting, error } = useWeb3()

  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <div className="card w-full max-w-md shadow-xl bg-base-100">
        <div className="card-body items-center text-center gap-4">
          <h1 className="card-title text-2xl">Humanitarian Aid Escrow</h1>
          <p className="text-base-content/60">
            Connect your MetaMask wallet to access the platform.
          </p>
          <button className="btn btn-primary w-full" onClick={connect} disabled={connecting}>
            {connecting ? <span className="loading loading-spinner" /> : 'Connect MetaMask'}
          </button>
          {error && (
            <div className="alert alert-error w-full">
              <span className="text-sm">{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Shared transaction helper used by every component that writes to the contract.
// Centralises loading state, toast notifications, and error handling so pages don't repeat this logic.
import toast from 'react-hot-toast'

// txPromise  — the contract call e.g. instance.postMission(...)
// onSuccess  — callback to refresh UI after the tx is mined (usually refetch)
// setLoading — state setter to show/hide spinner on the button
// successMsg — toast message shown after confirmation
export const sendTx = async (txPromise, { onSuccess, setLoading, successMsg = 'Transaction confirmed!' } = {}) => {
  try {
    setLoading?.(true)

    const tx = await txPromise        // MetaMask signs and submits the transaction
    if (tx?.wait) await tx.wait()     // Wait for the transaction to be mined in Ganache before updating UI

    toast.success(successMsg)
    onSuccess?.()
  } catch (err) {
    // ethers v6 surfaces revert reasons in err.reason or err.shortMessage
    const msg = err?.reason ?? err?.shortMessage ?? err?.message ?? 'Transaction failed'
    toast.error(msg)
    console.error('Transaction error:', err)
  } finally {
    setLoading?.(false)
  }
}

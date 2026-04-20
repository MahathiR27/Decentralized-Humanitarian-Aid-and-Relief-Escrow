import toast from 'react-hot-toast'

export async function sendTx(txPromise, { onSuccess, setLoading, successMsg = 'Transaction confirmed!' } = {}) {
  try {
    setLoading?.(true)
    await txPromise
    toast.success(successMsg)
    onSuccess?.()
  } catch (err) {
    toast.error(err?.message ?? 'Transaction failed')
    console.error('Transaction error:', err)
  } finally {
    setLoading?.(false)
  }
}

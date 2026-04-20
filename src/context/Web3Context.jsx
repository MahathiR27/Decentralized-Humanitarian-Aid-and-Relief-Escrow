import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { createContract } from '../utils/contractLoader.js'

const Web3Context = createContext(null)

export function Web3Provider({ children }) {
  const [web3, setWeb3] = useState(null)
  const [account, setAccount] = useState(null)
  const [instance, setInstance] = useState(null)
  const [user, setUser] = useState(null)
  const [connecting, setConnecting] = useState(false)
  const [error, setError] = useState(null)

  const loadUser = useCallback(async (inst, addr) => {
    if (!inst || !addr) return null
    try {
      const u = await inst.users(addr)
      const userData = {
        name: u.name,
        role: Number(u.role),
        walletAddress: u.walletAddress,
        reputationScore: Number(u.reputationScore),
        isRegistered: u.isRegistered,
      }
      setUser(userData)
      return userData
    } catch (e) {
      console.error('loadUser failed:', e)
      return null
    }
  }, [])

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      setError('MetaMask not installed. Please install it to continue.')
      return
    }
    try {
      setConnecting(true)
      setError(null)
      await window.ethereum.request({ method: 'eth_requestAccounts' })
      const { contract, web3: w3 } = await createContract()
      const accounts = await w3.eth.getAccounts()
      const addr = accounts[0].toLowerCase()
      const inst = await contract.deployed()

      setWeb3(w3)
      setAccount(addr)
      setInstance(inst)
      await loadUser(inst, addr)
    } catch (err) {
      setError(err.message ?? 'Connection failed')
      console.error('connect error:', err)
    } finally {
      setConnecting(false)
    }
  }, [loadUser])

  const refreshUser = useCallback(async () => {
    if (!instance || !account) return
    await loadUser(instance, account)
  }, [instance, account, loadUser])

  // Handle MetaMask account switch
  useEffect(() => {
    if (!window.ethereum) return
    const handler = () => connect()
    window.ethereum.on('accountsChanged', handler)
    return () => window.ethereum.removeListener('accountsChanged', handler)
  }, [connect])

  return (
    <Web3Context.Provider value={{ web3, account, instance, user, connecting, error, connect, refreshUser }}>
      {children}
    </Web3Context.Provider>
  )
}

export const useWeb3 = () => useContext(Web3Context)

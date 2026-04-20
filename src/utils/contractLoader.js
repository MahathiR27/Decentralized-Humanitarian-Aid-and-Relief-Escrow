export async function createContract() {
  if (!window.Web3) throw new Error('web3.min.js not loaded')
  if (!window.TruffleContract) throw new Error('truffle-contract.js not loaded')
  if (!window.ethereum) throw new Error('MetaMask not found')

  const artifact = (await import('@contracts/HumanAidContract.json')).default
  const web3 = new window.Web3(window.ethereum)
  const contract = window.TruffleContract(artifact)
  contract.setProvider(web3.currentProvider)
  return { contract, web3 }
}

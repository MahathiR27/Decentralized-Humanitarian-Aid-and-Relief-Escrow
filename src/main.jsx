// Entry point for the React app.
// Web3Provider wraps everything so any component can access wallet/contract state via useWeb3().
// Toaster renders toast notifications triggered by sendTx() in lib/tx.js.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import { Web3Provider } from './lib/web3.jsx'
import App from './App.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Web3Provider>
      <App />
      <Toaster position="top-right" />
    </Web3Provider>
  </StrictMode>
)

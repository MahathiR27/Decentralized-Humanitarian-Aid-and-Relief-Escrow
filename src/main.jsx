import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import { Web3Provider } from './context/Web3Context.jsx'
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

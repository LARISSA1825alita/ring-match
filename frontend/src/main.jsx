import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './auth/AuthContext'
import { ToastProvider } from './components/Toast'
import { api } from './api/client'
import { DEMO } from './demo/flag'
import './styles/global.css'

// En GitHub Pages no hay backend: las peticiones las atiende el servidor simulado.
if (DEMO) {
  const { demoAdapter } = await import('./demo/adapter')
  api.defaults.adapter = demoAdapter
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)

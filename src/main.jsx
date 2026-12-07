import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './auth/AuthContext.jsx'
import { AlertsProvider } from './context/AlertsContext.jsx'
import { IncidentsProvider } from './context/IncidentsContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AlertsProvider>
          <IncidentsProvider>
            <App />
          </IncidentsProvider>
        </AlertsProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
)

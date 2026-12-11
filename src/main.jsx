import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import './responsive.css'
import App from './App.jsx'
import { AuthProvider } from './auth/AuthContext.jsx'
import { AlertsProvider } from './context/AlertsContext.jsx'
import { IncidentsProvider } from './context/IncidentsContext.jsx'
import { SheltersProvider } from './context/SheltersContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AlertsProvider>
          <IncidentsProvider>
            <SheltersProvider>
              <App />
            </SheltersProvider>
          </IncidentsProvider>
        </AlertsProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
)

import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import { RequireAuth, RequirePermission } from './auth/Guards.jsx'
import LoginPage from './pages/LoginPage.jsx'
import Dashboard from './pages/Dashboard.jsx'
import MapPage from './pages/MapPage.jsx'
import ReportPage from './pages/ReportPage.jsx'
import IncidentsPage from './pages/IncidentsPage.jsx'
import TrackingPage from './pages/TrackingPage.jsx'
import UsersPage from './pages/UsersPage.jsx'
import InstructionsPage from './pages/InstructionsPage.jsx'
import SheltersPage from './pages/SheltersPage.jsx'
import AlertsPage from './pages/AlertsPage.jsx'
import ContactsPage from './pages/ContactsPage.jsx'
import Placeholder from './pages/Placeholder.jsx'

// Wraps a page so only roles with the permission can open it.
const Guard = ({ perm, children }) => <RequirePermission perm={perm}>{children}</RequirePermission>

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/map" element={<Guard perm="useMap"><MapPage /></Guard>} />
          <Route path="/report" element={<Guard perm="submitReport"><ReportPage /></Guard>} />
          <Route path="/incidents" element={<IncidentsPage />} />
          <Route path="/tracking" element={<TrackingPage />} />
          <Route path="/shelters" element={<Guard perm="monitorShelters"><SheltersPage /></Guard>} />
          <Route path="/alerts" element={<Guard perm="viewAlerts"><AlertsPage /></Guard>} />
          <Route path="/contacts" element={<Guard perm="viewContacts"><ContactsPage /></Guard>} />
          <Route path="/instructions" element={<Guard perm="viewInstructions"><InstructionsPage /></Guard>} />
          <Route path="/users" element={<Guard perm="manageUsers"><UsersPage /></Guard>} />
          <Route path="*" element={<Placeholder title="Page not found" phase={null} />} />
        </Route>
      </Route>
    </Routes>
  )
}

import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Placeholder from './pages/Placeholder.jsx'
import MapPage from './pages/MapPage.jsx'
import ReportPage from './pages/ReportPage.jsx'
import IncidentsPage from './pages/IncidentsPage.jsx'
import TrackingPage from './pages/TrackingPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/report" element={<ReportPage />} />
        <Route path="/incidents" element={<IncidentsPage />} />
        <Route path="/tracking" element={<TrackingPage />} />
        <Route path="/alerts" element={<Placeholder title="Alerts & Broadcasts" phase={6} />} />
        <Route path="/contacts" element={<Placeholder title="Emergency Contacts" phase={6} />} />
        <Route path="/users" element={<Placeholder title="User Management" phase={5} />} />
        <Route path="*" element={<Placeholder title="Page not found" phase={null} />} />
      </Route>
    </Routes>
  )
}

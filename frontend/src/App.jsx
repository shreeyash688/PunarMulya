import { Route, Routes } from 'react-router-dom';
import { PublicOnly, RequireAuth, RequireProfile } from './auth/guards.jsx';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ProfileSetup from './pages/ProfileSetup.jsx';
import Scan from './pages/Scan.jsx';
import Inventory from './pages/Inventory.jsx';
import Recyclers from './pages/Recyclers.jsx';
import History from './pages/History.jsx';
import Profile from './pages/Profile.jsx';
import ScanResult from './pages/ScanResult.jsx';
import Shop from './pages/Shop.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="login" element={<PublicOnly><Login /></PublicOnly>} />
      <Route path="register" element={<PublicOnly><Register /></PublicOnly>} />

      <Route element={<RequireAuth />}>
        <Route path="setup-profile" element={<ProfileSetup />} />

        <Route element={<RequireProfile />}>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="scan" element={<Scan />} />
            <Route path="scans/:scanId" element={<ScanResult />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="recyclers" element={<Recyclers />} />
            <Route path="history" element={<History />} />
            <Route path="profile" element={<Profile />} />
            <Route path="shop" element={<Shop />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}

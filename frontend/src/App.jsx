import { Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { FullPageLoading, PublicOnly, RequireAuth, RequireProfile } from './auth/guards.jsx';
import Layout from './components/Layout.jsx';
import { pages } from './routes.js';

const {
  Dashboard,
  Login,
  Register,
  ProfileSetup,
  Scan,
  ScanResult,
  Inventory,
  Recyclers,
  History,
  Profile,
  Shop,
  NotFound,
} = pages;

export default function App() {
  return (
    // Pages inside the app layout show their own loading state under the menu (see Layout).
    <Suspense fallback={<FullPageLoading label="Loading" />}>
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
    </Suspense>
  );
}

import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Placeholder from './pages/Placeholder.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="scan" element={<Placeholder title="Scan a device" phase={3} />} />
        <Route path="inventory" element={<Placeholder title="Inventory" phase={4} />} />
        <Route path="recyclers" element={<Placeholder title="Find a recycler" phase={5} />} />
        <Route path="history" element={<Placeholder title="Scan history" phase={6} />} />
        <Route path="profile" element={<Placeholder title="Profile" phase={6} />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

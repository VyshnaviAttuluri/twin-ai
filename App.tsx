import React from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import Marketing from './pages/Marketing';
import Dashboard from './pages/app/Dashboard';
import CreateTwin from './pages/app/CreateTwin';
import AdminDashboard from './pages/admin/AdminDashboard';
import { DevNavigation } from './components/DevNavigation';

const App: React.FC = () => {
  return (
    <Router>
      <DevNavigation />
      <Routes>
        <Route path="/" element={<Marketing />} />
        <Route path="/app" element={<Dashboard />} />
        <Route path="/app/create" element={<CreateTwin />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </Router>
  );
};

export default App;
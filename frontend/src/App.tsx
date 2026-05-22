import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Attendance from './pages/Attendance';
import EngagementAnalytics from './pages/EngagementAnalytics';
import Alerts from './pages/Alerts';
import StudentsList from './pages/StudentsList';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Layout from './components/Layout';
import ScrollToTop from './components/ScrollToTop';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
  };

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  return (
    <div className={isDarkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
        <Router>
          <ScrollToTop />
          <Routes>
            <Route
              path="/login"
              element={
                isAuthenticated ? (
                  <Navigate to="/dashboard" />
                ) : (
                  <Login onLogin={handleLogin} />
                )
              }
            />
            <Route
              path="/*"
              element={
                isAuthenticated ? (
                  <Layout onLogout={handleLogout} isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode}>
                    <Routes>
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/attendance" element={<Attendance />} />
                      <Route path="/engagement" element={<EngagementAnalytics />} />
                      <Route path="/alerts" element={<Alerts />} />
                      <Route path="/students" element={<StudentsList />} />
                      <Route path="/reports" element={<Reports />} />
                      <Route path="/settings" element={<Settings />} />
                      <Route path="*" element={<Navigate to="/dashboard" />} />
                    </Routes>
                  </Layout>
                ) : (
                  <Navigate to="/login" />
                )
              }
            />
          </Routes>
        </Router>
      </div>
    </div>
  );
}
import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import CyberLaserCanvas from './components/CyberLaserCanvas';
import ApplyNavbar from './components/ApplyNavbar';
import Footer from './components/Footer';
import { DEFAULT_COHORT_CONFIG } from './config/cohort';

import ApplyForm from './pages/ApplyForm';
import StatusCheck from './pages/StatusCheck';
import Legal from './pages/Legal';
import ManagePortal from './pages/ManagePortal';

export default function App() {
  const [cohortConfig, setCohortConfig] = useState(DEFAULT_COHORT_CONFIG);
  const [configLoading, setConfigLoading] = useState(true);
  const location = useLocation();
  const isManageRoute =
    location.pathname === '/manage' ||
    location.pathname.startsWith('/manage/') ||
    location.pathname === '/manageold';
  const isStatusRoute = location.pathname === '/status';
  const isLegalRoute = location.pathname === '/legal' || location.pathname.startsWith('/legal/');

  const loadCohortConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/config');
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.success && data.config) {
        setCohortConfig((prev) => ({
          ...prev,
          ...data.config
        }));
      }
    } catch {
      // Keep static DEFAULT_COHORT_CONFIG fallback if API is unreachable
    } finally {
      setConfigLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCohortConfig();
  }, [loadCohortConfig]);

  useEffect(() => {
    if (location.pathname === '/manageold') {
      document.title = 'Fall 2K26 Phase 2 Dashboard • CodeLABS';
    } else if (isManageRoute) {
      document.title = `Management Dashboard • ${cohortConfig.cohortName} • CodeLABS`;
    } else if (isStatusRoute) {
      document.title = `Check Status • ${cohortConfig.cohortName} • CodeLABS`;
    } else if (isLegalRoute) {
      if (location.pathname === '/legal/privacy') {
        document.title = 'Privacy Policy • CodeLABS';
      } else if (location.pathname === '/legal/terms') {
        document.title = 'Terms & Conditions • CodeLABS';
      } else {
        document.title = 'Legal • CodeLABS';
      }
    } else if (cohortConfig.cohortName) {
      document.title = `Apply • CodeLABS Hirings ${cohortConfig.cohortName} • JMIT Radaur`;
    }
  }, [cohortConfig.cohortName, isManageRoute, isStatusRoute, isLegalRoute, location.pathname]);

  const handleConfigUpdated = useCallback((nextConfig) => {
    setCohortConfig((prev) => ({ ...prev, ...nextConfig }));
  }, []);

  return (
    <div
      className={`app-layout ${isManageRoute ? 'dashboard-shell' : ''}`}
      style={isLegalRoute ? { background: '#14161b', color: '#f4f4f6' } : undefined}
    >
      {/* Ambient Winter Mountain Background (public portal only, disabled on legal) */}
      {!isManageRoute && !isLegalRoute && <CyberLaserCanvas />}

      {/* Navigation Header */}
      <ApplyNavbar />

      {/* Main Routes */}
      <div className="main-content-wrapper">
        <Routes>
          <Route path="/" element={<ApplyForm cohortConfig={cohortConfig} configLoading={configLoading} />} />
          <Route path="/status" element={<StatusCheck cohortConfig={cohortConfig} />} />
          <Route path="/legal" element={<Legal />} />
          <Route path="/legal/:section" element={<Legal />} />
          <Route
            path="/manage"
            element={
              <ManagePortal
                cohortConfig={cohortConfig}
                onConfigUpdated={handleConfigUpdated}
              />
            }
          />
          <Route
            path="/manageold"
            element={
              <ManagePortal
                legacyMode={true}
                cohortConfig={cohortConfig}
                onConfigUpdated={handleConfigUpdated}
              />
            }
          />
          <Route path="*" element={<ApplyForm cohortConfig={cohortConfig} configLoading={configLoading} />} />
        </Routes>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}

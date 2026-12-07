import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route } from 'react-router-dom';
import CyberLaserCanvas from './components/CyberLaserCanvas';
import ApplyNavbar from './components/ApplyNavbar';
import Footer from './components/Footer';
import { DEFAULT_COHORT_CONFIG } from './config/cohort';

import ApplyForm from './pages/ApplyForm';
import ManagePortal from './pages/ManagePortal';

export default function App() {
  const [cohortConfig, setCohortConfig] = useState(DEFAULT_COHORT_CONFIG);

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
    }
  }, []);

  useEffect(() => {
    loadCohortConfig();
  }, [loadCohortConfig]);

  useEffect(() => {
    if (cohortConfig.cohortName) {
      document.title = `Apply • CodeLABS Hirings ${cohortConfig.cohortName} • JMIT Radaur`;
    }
  }, [cohortConfig.cohortName]);

  const handleConfigUpdated = useCallback((nextConfig) => {
    setCohortConfig((prev) => ({ ...prev, ...nextConfig }));
  }, []);

  return (
    <div className="app-layout">
      {/* Calm Ambient Background */}
      <CyberLaserCanvas />

      {/* Navigation Header */}
      <ApplyNavbar />

      {/* Main Routes */}
      <div className="main-content-wrapper">
        <Routes>
          <Route path="/" element={<ApplyForm cohortConfig={cohortConfig} />} />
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
            path="/admin"
            element={
              <ManagePortal
                cohortConfig={cohortConfig}
                onConfigUpdated={handleConfigUpdated}
              />
            }
          />
          <Route path="*" element={<ApplyForm cohortConfig={cohortConfig} />} />
        </Routes>
      </div>

      {/* Full Claude Footer */}
      <Footer />
    </div>
  );
}

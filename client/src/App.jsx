import React from 'react';
import { Routes, Route } from 'react-router-dom';
import CyberLaserCanvas from './components/CyberLaserCanvas';
import ApplyNavbar from './components/ApplyNavbar';
import Footer from './components/Footer';

import ApplyForm from './pages/ApplyForm';
import ManagePortal from './pages/ManagePortal';

export default function App() {
  return (
    <div className="app-layout">
      {/* Calm Ambient Background */}
      <CyberLaserCanvas />

      {/* Navigation Header */}
      <ApplyNavbar />

      {/* Main Routes */}
      <div className="main-content-wrapper">
        <Routes>
          <Route path="/" element={<ApplyForm />} />
          <Route path="/manage" element={<ManagePortal />} />
          <Route path="/admin" element={<ManagePortal />} />
          <Route path="*" element={<ApplyForm />} />
        </Routes>
      </div>

      {/* Full Claude Footer */}
      <Footer />
    </div>
  );
}

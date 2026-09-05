import React from 'react';
import { Routes, Route } from 'react-router-dom';
import CyberLaserCanvas from './components/CyberLaserCanvas';
import ApplyNavbar from './components/ApplyNavbar';
import Footer from './components/Footer';

import ApplyForm from './pages/ApplyForm';
import SuccessConfirmation from './pages/SuccessConfirmation';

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
          <Route path="/success" element={<SuccessConfirmation />} />
        </Routes>
      </div>

      {/* Full Claude Footer */}
      <Footer />
    </div>
  );
}

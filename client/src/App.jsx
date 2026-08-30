import React from 'react';
import { Routes, Route } from 'react-router-dom';
import CyberLaserCanvas from './components/CyberLaserCanvas';
import ApplyNavbar from './components/ApplyNavbar';
import Footer from './components/Footer';

import ApplyForm from './pages/ApplyForm';
import SuccessConfirmation from './pages/SuccessConfirmation';
import AdminApplicants from './pages/AdminApplicants';

export default function App() {
  return (
    <div className="app-layout">
      {/* 60FPS Optical Laser Background */}
      <CyberLaserCanvas />

      {/* Form Portal Header */}
      <ApplyNavbar />

      {/* Routes */}
      <div className="main-content-wrapper">
        <Routes>
          <Route path="/" element={<ApplyForm />} />
          <Route path="/success" element={<SuccessConfirmation />} />
          <Route path="/admin" element={<AdminApplicants />} />
        </Routes>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}

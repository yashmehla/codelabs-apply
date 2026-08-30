import React from 'react';
import { Link } from 'react-router-dom';

export default function ApplyNavbar() {
  return (
    <nav className="navbar">
      <div className="container nav-inner">
        <a href="https://codelabs.mxhl.in" className="brand-link">
          <img src="/assets/logo.png" alt="CodeLABS Logo" className="brand-logo-img" />
          <div>
            <div className="brand-name">CodeLABS</div>
            <div className="brand-sub">FALL 2026 INTAKE GATEWAY • JMIT RADAUR</div>
          </div>
        </a>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <a href="https://codelabs.mxhl.in" className="btn-brutal btn-dark btn-sm">
            &larr; Return to Main Club Site
          </a>
        </div>
      </div>
    </nav>
  );
}

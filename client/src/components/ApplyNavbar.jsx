import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';

export default function ApplyNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const toggleMenu = () => {
    setMobileOpen(prev => !prev);
  };

  const closeMenu = () => {
    setMobileOpen(false);
  };

  return (
    <nav className="navbar">
      <div className="container nav-inner">
        <a href="https://codelabs.mxhl.in" className="brand-link" onClick={closeMenu}>
          <img src="/assets/logo.png" alt="CodeLABS Logo" className="brand-logo-img" />
          <div>
            <div className="brand-name">CodeLABS</div>
            <div className="brand-sub">FALL 2026 INTAKE GATEWAY • JMIT RADAUR</div>
          </div>
        </a>

        {/* Minimalist Hamburger Button */}
        <button 
          className={`mobile-toggle ${mobileOpen ? 'active' : ''}`}
          onClick={toggleMenu}
          aria-label="Toggle Navigation Menu"
          type="button"
        >
          <div className="hamburger-icon">
            <div className="hamburger-line"></div>
            <div className="hamburger-line"></div>
            <div className="hamburger-line"></div>
          </div>
        </button>

        {/* Desktop Nav Links */}
        <ul className="nav-links-wrap">
          <li><Link to="/" className="nav-item-link active">Intake Form</Link></li>
          <li><a href="https://codelabs.mxhl.in/domains" className="nav-item-link">3 Domains</a></li>
          <li><a href="https://codelabs.mxhl.in/members" className="nav-item-link">Leadership</a></li>
          <li><a href="https://codelabs.mxhl.in/news" className="nav-item-link">Newsroom</a></li>
          <li>
            <a href="https://codelabs.mxhl.in" className="btn-brutal btn-sm external-apply-btn">
              &larr; Main Club Site
            </a>
          </li>
        </ul>

        {/* Slide-Down Mobile Menu */}
        <div className={`mobile-dropdown-menu ${mobileOpen ? 'active' : ''}`}>
          <Link to="/" className="mobile-menu-item active" onClick={closeMenu}>
            <span>Candidate Intake Form</span>
            <span>&rarr;</span>
          </Link>
          <a href="https://codelabs.mxhl.in" className="mobile-menu-item" onClick={closeMenu}>
            <span>Club Overview &amp; Home</span>
            <span>&rarr;</span>
          </a>
          <a href="https://codelabs.mxhl.in/domains" className="mobile-menu-item" onClick={closeMenu}>
            <span>3 Domain Curricula</span>
            <span>&rarr;</span>
          </a>
          <a href="https://codelabs.mxhl.in/members" className="mobile-menu-item" onClick={closeMenu}>
            <span>Leadership &amp; Mentors</span>
            <span>&rarr;</span>
          </a>
          <a href="https://codelabs.mxhl.in/news" className="mobile-menu-item" onClick={closeMenu}>
            <span>Official Dispatches</span>
            <span>&rarr;</span>
          </a>
          <Link to="/admin" className="mobile-menu-item" onClick={closeMenu} style={{ borderTop: '1px solid var(--border-bold)', color: 'var(--accent-red-bright)' }}>
            <span>Admin Review Portal</span>
            <span>&rarr;</span>
          </Link>
          <a 
            href="https://codelabs.mxhl.in" 
            className="btn-brutal mobile-menu-cta external-apply-btn"
            onClick={closeMenu}
          >
            &larr; Return to Main Site
          </a>
        </div>
      </div>
    </nav>
  );
}

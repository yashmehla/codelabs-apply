import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import AnnouncementTicker from './AnnouncementTicker';

const MAIN_SITE = "https://codelabs.mxhl.in";

export default function ApplyNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    document.body.style.overflow = '';
  }, [location.pathname]);

  const toggleMenu = () => {
    setMobileOpen(prev => {
      const next = !prev;
      document.body.style.overflow = next ? 'hidden' : '';
      return next;
    });
  };

  const closeMenu = () => {
    setMobileOpen(false);
    document.body.style.overflow = '';
  };

  return (
    <>
      <header className="navbar-wrapper" role="banner">
        {/* Top Announcements Marquee Bar */}
        <AnnouncementTicker />

        <div className="navbar-main">
          <div className="container nav-inner">
            {/* Official CodeLABS Logo + "Code" (Claude Serif Red) & "LABS" (Bold Sans White) */}
            <a href={MAIN_SITE} className="brand-link" onClick={closeMenu} aria-label="CodeLABS Home">
              <img 
                src="/assets/logo.png" 
                alt="CodeLABS Logo" 
                className="brand-logo-img" 
              />
              <span className="brand-wordmark">
                <span className="brand-code">Code</span>
                <span className="brand-labs">LABS</span>
              </span>
            </a>

            {/* Desktop Navigation */}
            <nav className="nav-links-wrap" aria-label="Main Navigation">
              <NavLink to="/" className={({ isActive }) => `nav-item-link ${isActive ? 'active' : ''}`}>
                Intake Form
              </NavLink>
              <a href={`${MAIN_SITE}/domains`} className="nav-item-link">
                Domains
              </a>
              <a href={`${MAIN_SITE}/members`} className="nav-item-link">
                Members &amp; Leads
              </a>
              <a href={`${MAIN_SITE}/news`} className="nav-item-link">
                Newsroom
              </a>
              <NavLink to="/admin" className={({ isActive }) => `nav-item-link ${isActive ? 'active' : ''}`}>
                Admin Portal
              </NavLink>

              <div className="nav-cta-group">
                <a href={MAIN_SITE} className="btn-outline btn-sm">
                  &larr; Main Club Site
                </a>
              </div>
            </nav>

            {/* Mobile Hamburger Toggle */}
            <button 
              className={`mobile-toggle-btn ${mobileOpen ? 'is-open' : ''}`}
              onClick={toggleMenu}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              type="button"
            >
              <span className="toggle-bar"></span>
              <span className="toggle-bar"></span>
              <span className="toggle-bar"></span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fullscreen Navigation Overlay */}
      <div 
        className={`mobile-menu-overlay ${mobileOpen ? 'is-visible' : ''}`}
        aria-hidden={!mobileOpen}
      >
        <div className="mobile-menu-content">
          <div className="mobile-menu-header">
            <a href={MAIN_SITE} className="brand-link" onClick={closeMenu}>
              <img 
                src="/assets/logo.png" 
                alt="CodeLABS Logo" 
                className="brand-logo-img" 
              />
              <span className="brand-wordmark">
                <span className="brand-code">Code</span>
                <span className="brand-labs">LABS</span>
              </span>
            </a>
            <button 
              type="button" 
              className="mobile-close-btn" 
              onClick={closeMenu}
              aria-label="Close menu"
            >
              &times;
            </button>
          </div>

          <nav className="mobile-nav-list">
            <NavLink 
              to="/" 
              className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}
              onClick={closeMenu}
            >
              <div className="mobile-link-title">Candidate Intake Form</div>
              <div className="mobile-link-sub">Official Fall 2026 intake application gateway</div>
            </NavLink>

            <a 
              href={`${MAIN_SITE}/domains`} 
              className="mobile-nav-link"
              onClick={closeMenu}
            >
              <div className="mobile-link-title">3 Domain Curricula</div>
              <div className="mobile-link-sub">AI &amp; ML, Fullstack Systems, Technical DSA</div>
            </a>

            <a 
              href={`${MAIN_SITE}/members`} 
              className="mobile-nav-link"
              onClick={closeMenu}
            >
              <div className="mobile-link-title">Members &amp; Leads</div>
              <div className="mobile-link-sub">Faculty advisors &amp; student roster</div>
            </a>

            <a 
              href={`${MAIN_SITE}/news`} 
              className="mobile-nav-link"
              onClick={closeMenu}
            >
              <div className="mobile-link-title">Newsroom &amp; Articles</div>
              <div className="mobile-link-sub">Official announcements &amp; technical dispatches</div>
            </a>

            <NavLink 
              to="/admin" 
              className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}
              onClick={closeMenu}
            >
              <div className="mobile-link-title">Admin Review Portal</div>
              <div className="mobile-link-sub">Applicant screening &amp; status management</div>
            </NavLink>
          </nav>

          <div className="mobile-menu-footer">
            <a 
              href={MAIN_SITE} 
              className="btn-white" 
              style={{ width: '100%', justifyContent: 'center', padding: '0.85rem' }}
              onClick={closeMenu}
            >
              &larr; Return to Main Club Site
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

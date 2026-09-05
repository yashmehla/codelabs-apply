import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getMainSiteUrl } from '../utils/navigation';

export default function ApplyNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mainSiteUrl, setMainSiteUrl] = useState('https://codelabs.mxhl.in');
  const location = useLocation();

  useEffect(() => {
    setMainSiteUrl(getMainSiteUrl());
  }, []);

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
        <div className="container nav-inner">
          {/* Brand Mark */}
          <a href={mainSiteUrl} className="brand-link" onClick={closeMenu} aria-label="CodeLABS Home">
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

          {/* Desktop Nav Links */}
          <nav className="nav-links-wrap" aria-label="Main Navigation">
            <a href={mainSiteUrl} className="nav-item-link">Overview</a>
            <a href={`${mainSiteUrl}/domains`} className="nav-item-link">Domains</a>
            <a href={`${mainSiteUrl}/members`} className="nav-item-link">Members</a>
            <a href={`${mainSiteUrl}/news`} className="nav-item-link">News</a>
            <a href={mainSiteUrl} className="btn-outline btn-sm" style={{ marginLeft: '0.5rem' }}>
              &larr; Main Site
            </a>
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
      </header>

      {/* Mobile Fullscreen Navigation Overlay */}
      <div 
        className={`mobile-menu-overlay ${mobileOpen ? 'is-visible' : ''}`}
        aria-hidden={!mobileOpen}
      >
        <div className="mobile-menu-content">
          <div className="mobile-menu-header">
            <a href={mainSiteUrl} className="brand-link" onClick={closeMenu}>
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
            <a 
              href={mainSiteUrl} 
              className="mobile-nav-link"
              onClick={closeMenu}
            >
              <div className="mobile-link-title">Club Overview &amp; Home</div>
              <div className="mobile-link-sub">Mission, directives &amp; roadmap</div>
            </a>

            <a 
              href={`${mainSiteUrl}/domains`} 
              className="mobile-nav-link"
              onClick={closeMenu}
            >
              <div className="mobile-link-title">3 Domain Curricula</div>
              <div className="mobile-link-sub">AI &amp; ML, Fullstack Systems, Technical DSA</div>
            </a>

            <a 
              href={`${mainSiteUrl}/members`} 
              className="mobile-nav-link"
              onClick={closeMenu}
            >
              <div className="mobile-link-title">Members &amp; Leads</div>
              <div className="mobile-link-sub">Faculty advisors &amp; student roster</div>
            </a>

            <a 
              href={`${mainSiteUrl}/news`} 
              className="mobile-nav-link"
              onClick={closeMenu}
            >
              <div className="mobile-link-title">Newsroom &amp; Articles</div>
              <div className="mobile-link-sub">Official announcements &amp; dispatches</div>
            </a>
          </nav>

          <div className="mobile-menu-footer">
            <a 
              href={mainSiteUrl} 
              className="btn-white" 
              style={{ width: '100%', justifyContent: 'center', padding: '0.85rem' }}
              onClick={closeMenu}
            >
              &larr; Return to Main Site
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

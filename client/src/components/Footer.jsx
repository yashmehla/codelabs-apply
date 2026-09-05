import React from 'react';
import { NavLink } from 'react-router-dom';

const MAIN_SITE = "https://codelabs.mxhl.in";
const GITHUB_ORG = "https://github.com/codelabs-club";

export default function Footer() {
  return (
    <footer className="footer" aria-label="Site Footer">
      <div className="container">
        <div className="footer-main-grid">
          <div>
            <div className="brand-link" style={{ marginBottom: '1.25rem' }}>
              <img 
                src="/assets/logo.png" 
                alt="CodeLABS Logo" 
                className="brand-logo-img" 
                style={{ height: '32px' }}
              />
              <span className="brand-wordmark">
                <span className="brand-code">Code</span>
                <span className="brand-labs">LABS</span>
              </span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.65, maxWidth: '360px' }}>
              Official Technical &amp; Computing Club of <strong>Seth Jai Parkash Mukand Lal Institute of Engineering and Technology (JMIT)</strong>, Radaur, Haryana.
            </p>
          </div>

          <div>
            <div className="footer-head">Intake &amp; Portal</div>
            <ul className="footer-nav-list">
              <li><NavLink to="/">Candidate Intake Form</NavLink></li>
              <li><NavLink to="/admin">Admin Review Portal</NavLink></li>
              <li><a href={MAIN_SITE} target="_blank" rel="noopener noreferrer">Club Overview &rarr;</a></li>
              <li><a href={`${MAIN_SITE}/domains`} target="_blank" rel="noopener noreferrer">Domain Curricula &rarr;</a></li>
              <li><a href={`${MAIN_SITE}/members`} target="_blank" rel="noopener noreferrer">Members &amp; Leads &rarr;</a></li>
              <li><a href={`${MAIN_SITE}/news`} target="_blank" rel="noopener noreferrer">Official Newsroom &rarr;</a></li>
            </ul>
          </div>

          <div>
            <div className="footer-head">3 Domain Tracks</div>
            <ul className="footer-nav-list">
              <li><a href={`${MAIN_SITE}/domains#domain-ai`} target="_blank" rel="noopener noreferrer">AI &amp; Machine Learning</a></li>
              <li><a href={`${MAIN_SITE}/domains#domain-dev`} target="_blank" rel="noopener noreferrer">Development (MERN &amp; Java)</a></li>
              <li><a href={`${MAIN_SITE}/domains#domain-dsa`} target="_blank" rel="noopener noreferrer">Technical (DSA in C++ &amp; Java)</a></li>
            </ul>
          </div>

          <div>
            <div className="footer-head">Community &amp; Campus</div>
            <ul className="footer-nav-list">
              <li><a href={GITHUB_ORG} target="_blank" rel="noopener noreferrer">GitHub Organization &rarr;</a></li>
              <li><a href="https://www.linkedin.com/company/thecodelabsorg/" target="_blank" rel="noopener noreferrer">LinkedIn Page &rarr;</a></li>
              <li><a href="https://jmit.ac.in" target="_blank" rel="noopener noreferrer">JMIT Official Website &rarr;</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom-line">
          <div>&copy; 2026 CodeLABS JMIT Radaur. All rights reserved.</div>
          <div>Student Computing &amp; Engineering Community • JMIT Radaur</div>
        </div>
      </div>
    </footer>
  );
}

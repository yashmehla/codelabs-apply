import React from 'react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <img src="/assets/logo.png" alt="CodeLABS" style={{ height: '32px', width: 'auto', border: '1px solid var(--border-bold)', padding: '2px', background: '#000' }} />
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: '1.1rem', color: '#fff' }}>CodeLABS</div>
              <div className="mono" style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>OFFICIAL TECHNICAL &amp; COMPUTING CLUB &bull; JMIT RADAUR</div>
            </div>
          </div>

          <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            &copy; 2026 CodeLABS JMIT Radaur. All rights reserved. &bull; <a href="https://github.com/codelabs-club" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-red-bright)', textDecoration: 'none' }}>GitHub Org</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

import React from 'react';

export default function AnnouncementTicker() {
  return (
    <aside 
      className="ticker-wrap" 
      aria-label="Club Announcements" 
      style={{ 
        background: '#181816', 
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        height: '34px',
        width: '100%',
        maxWidth: '100%',
        overflow: 'hidden',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        whiteSpace: 'nowrap',
        zIndex: 10
      }}
    >
      <div 
        className="ticker-track"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          whiteSpace: 'nowrap',
          flexShrink: 0
        }}
      >
        <div className="ticker-item" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0 0.85rem', flexShrink: 0, whiteSpace: 'nowrap' }}>
          <span className="ticker-badge" style={{ background: 'rgba(188, 54, 62, 0.15)', color: '#d6454e', border: '1px solid rgba(188, 54, 62, 0.4)', borderRadius: '4px', padding: '0.1rem 0.45rem', fontSize: '0.62rem', fontWeight: 700, fontFamily: 'monospace' }}>
            INTAKE
          </span>
          <span style={{ fontSize: '0.72rem', color: '#b0aea5', fontFamily: 'monospace' }}>Fall 2026 Intakes commencing September 2026 • JMIT Radaur</span>
        </div>
        <span className="ticker-sep" style={{ color: 'rgba(255, 255, 255, 0.2)', margin: '0 0.4rem', flexShrink: 0 }}>•</span>
        <div className="ticker-item" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0 0.85rem', flexShrink: 0, whiteSpace: 'nowrap', fontSize: '0.72rem', color: '#b0aea5', fontFamily: 'monospace' }}>
          <span>Track 01: Artificial Intelligence &amp; Machine Learning</span>
        </div>
        <span className="ticker-sep" style={{ color: 'rgba(255, 255, 255, 0.2)', margin: '0 0.4rem', flexShrink: 0 }}>•</span>
        <div className="ticker-item" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0 0.85rem', flexShrink: 0, whiteSpace: 'nowrap', fontSize: '0.72rem', color: '#b0aea5', fontFamily: 'monospace' }}>
          <span>Track 02: Fullstack Systems (MERN &amp; Java 21)</span>
        </div>
        <span className="ticker-sep" style={{ color: 'rgba(255, 255, 255, 0.2)', margin: '0 0.4rem', flexShrink: 0 }}>•</span>
        <div className="ticker-item" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0 0.85rem', flexShrink: 0, whiteSpace: 'nowrap', fontSize: '0.72rem', color: '#b0aea5', fontFamily: 'monospace' }}>
          <span>Track 03: Technical Data Structures &amp; Algorithms</span>
        </div>
        <span className="ticker-sep" style={{ color: 'rgba(255, 255, 255, 0.2)', margin: '0 0.4rem', flexShrink: 0 }}>•</span>

        {/* Seamless marquee repetition */}
        <div className="ticker-item" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0 0.85rem', flexShrink: 0, whiteSpace: 'nowrap' }}>
          <span className="ticker-badge" style={{ background: 'rgba(188, 54, 62, 0.15)', color: '#d6454e', border: '1px solid rgba(188, 54, 62, 0.4)', borderRadius: '4px', padding: '0.1rem 0.45rem', fontSize: '0.62rem', fontWeight: 700, fontFamily: 'monospace' }}>
            INTAKE
          </span>
          <span style={{ fontSize: '0.72rem', color: '#b0aea5', fontFamily: 'monospace' }}>Fall 2026 Intakes commencing September 2026 • JMIT Radaur</span>
        </div>
        <span className="ticker-sep" style={{ color: 'rgba(255, 255, 255, 0.2)', margin: '0 0.4rem', flexShrink: 0 }}>•</span>
        <div className="ticker-item" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0 0.85rem', flexShrink: 0, whiteSpace: 'nowrap', fontSize: '0.72rem', color: '#b0aea5', fontFamily: 'monospace' }}>
          <span>Track 01: Artificial Intelligence &amp; Machine Learning</span>
        </div>
        <span className="ticker-sep" style={{ color: 'rgba(255, 255, 255, 0.2)', margin: '0 0.4rem', flexShrink: 0 }}>•</span>
        <div className="ticker-item" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0 0.85rem', flexShrink: 0, whiteSpace: 'nowrap', fontSize: '0.72rem', color: '#b0aea5', fontFamily: 'monospace' }}>
          <span>Track 02: Fullstack Systems (MERN &amp; Java 21)</span>
        </div>
        <span className="ticker-sep" style={{ color: 'rgba(255, 255, 255, 0.2)', margin: '0 0.4rem', flexShrink: 0 }}>•</span>
        <div className="ticker-item" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0 0.85rem', flexShrink: 0, whiteSpace: 'nowrap', fontSize: '0.72rem', color: '#b0aea5', fontFamily: 'monospace' }}>
          <span>Track 03: Technical Data Structures &amp; Algorithms</span>
        </div>
        <span className="ticker-sep" style={{ color: 'rgba(255, 255, 255, 0.2)', margin: '0 0.4rem', flexShrink: 0 }}>•</span>
      </div>
    </aside>
  );
}

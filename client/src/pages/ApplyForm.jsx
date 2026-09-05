import React, { useEffect } from 'react';

const TALLY_EMBED_URL = "https://tally.so/embed/rj4DgR?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1";

export default function ApplyForm() {
  useEffect(() => {
    // Load and initialize the Tally embed script for dynamic height resizing
    const scriptSrc = 'https://tally.so/widgets/embed.js';
    const existingScript = document.querySelector(`script[src="${scriptSrc}"]`);

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = scriptSrc;
      script.async = true;
      script.onload = () => {
        if (window.Tally) {
          window.Tally.loadEmbeds();
        }
      };
      document.body.appendChild(script);
    } else {
      if (window.Tally) {
        window.Tally.loadEmbeds();
      }
    }
  }, []);

  return (
    <main className="section" style={{ minHeight: '85vh', paddingBottom: '5rem', paddingTop: '3rem' }}>
      <div className="container" style={{ maxWidth: '960px' }}>
        
        {/* Header Intro */}
        <div style={{ marginBottom: '2.5rem', textAlign: 'center' }}>
          <div className="dark-pill" style={{ display: 'inline-flex', marginBottom: '1.25rem' }}>
            <span className="pill-dot"></span>
            <span>Fall 2026 Cohort Intake &bull; JMIT Radaur</span>
          </div>
          
          <h1 className="hero-title font-serif" style={{ fontSize: 'clamp(2.4rem, 5vw, 3.8rem)', marginBottom: '1rem', lineHeight: 1.15 }}>
            Candidate Application <span className="serif-italic" style={{ color: 'var(--accent-red-bright)' }}>Portal</span>
          </h1>
          
          <p style={{ maxWidth: '680px', margin: '0 auto', fontSize: '1.05rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            Welcome to the official intake gateway for <strong>CodeLABS</strong> at <strong>Seth Jai Parkash Mukand Lal Institute of Engineering and Technology (JMIT)</strong>. Fill out your details below to apply for your preferred domain track.
          </p>
        </div>

        {/* Claude Card Container for Tally Embed */}
        <div 
          className="claude-card" 
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-light)',
            borderRadius: '16px',
            padding: '1.5rem',
            position: 'relative',
            boxShadow: 'var(--shadow-card)',
            overflow: 'hidden'
          }}
        >
          {/* Top Status Header */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: '1.25rem',
            marginBottom: '1rem',
            borderBottom: '1px solid var(--border-light)',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#22c55e',
                display: 'inline-block',
                boxShadow: '0 0 10px rgba(34, 197, 94, 0.7)'
              }}></span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                Applications Live &bull; Commencing September 2026
              </span>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Secure Form Powered by Tally
            </span>
          </div>

          {/* Tally Responsive Iframe */}
          <iframe
            data-tally-src={TALLY_EMBED_URL}
            loading="lazy"
            width="100%"
            height="750"
            frameBorder="0"
            marginHeight="0"
            marginWidth="0"
            title="CodeLABS Candidate Application • JMIT Radaur"
            style={{
              border: 'none',
              width: '100%',
              minHeight: '650px',
              background: 'transparent'
            }}
          ></iframe>
        </div>

        {/* Footer Direct Link Assistance */}
        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Having trouble loading the form? You can also{' '}
            <a 
              href="https://tally.so/r/rj4DgR" 
              target="_blank" 
              rel="noopener noreferrer"
              style={{ color: 'var(--accent-red-bright)', textDecoration: 'underline' }}
            >
              open the application directly on Tally &rarr;
            </a>
          </p>
        </div>

      </div>
    </main>
  );
}

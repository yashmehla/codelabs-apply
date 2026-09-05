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
    <main className="section" style={{ minHeight: '85vh', paddingBottom: '4rem' }}>
      <div className="container" style={{ maxWidth: '920px' }}>
        
        {/* Header Intro */}
        <div className="section-head" style={{ marginBottom: '2rem', textAlign: 'center' }}>
          <div className="section-eyebrow" style={{ color: 'var(--accent-red-bright)', letterSpacing: '0.08em', marginBottom: '0.5rem' }}>
            FALL 2026 COHORT INTAKE &bull; JMIT RADAUR
          </div>
          <h1 className="section-title" style={{ fontSize: 'clamp(2rem, 4.5vw, 3rem)', marginBottom: '0.85rem' }}>
            Candidate Application Portal
          </h1>
          <p className="section-lead mx-auto" style={{ maxWidth: '720px', margin: '0 auto', fontSize: '0.98rem', color: 'var(--text-secondary)' }}>
            Welcome to the official intake gateway for <strong>CodeLABS</strong> at <strong>Seth Jai Parkash Mukand Lal Institute of Engineering and Technology (JMIT)</strong>. Fill out your candidate details and submit your application below.
          </p>
        </div>

        {/* Tally Embed Container */}
        <div style={{
          background: 'rgba(10, 14, 22, 0.94)',
          border: '1px solid var(--border-bold)',
          boxShadow: 'var(--shadow-black-lg)',
          borderRadius: '4px',
          padding: '1.5rem 1rem',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Top Status Bar */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: '1rem',
            marginBottom: '1.25rem',
            borderBottom: '1px solid var(--border-dim)',
            flexWrap: 'wrap',
            gap: '0.5rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#22c55e',
                display: 'inline-block',
                boxShadow: '0 0 8px rgba(34, 197, 94, 0.6)'
              }}></span>
              <span className="mono" style={{ fontSize: '0.74rem', color: '#f8fafc', fontWeight: 700 }}>
                APPLICATIONS OPEN &bull; COMMENCING SEPTEMBER 2026
              </span>
            </div>
            <span className="mono text-muted" style={{ fontSize: '0.72rem' }}>
              POWERED BY TALLY &bull; SECURE FORM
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

        {/* Footer Support Info */}
        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
            Having trouble loading the embed? You can also{' '}
            <a 
              href="https://tally.so/r/rj4DgR" 
              target="_blank" 
              rel="noopener noreferrer"
              style={{ color: 'var(--accent-red-bright)', textDecoration: 'underline' }}
            >
              open the application form directly on Tally &rarr;
            </a>
          </p>
        </div>

      </div>
    </main>
  );
}

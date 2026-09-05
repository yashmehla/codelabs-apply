import React, { useEffect } from 'react';

const TALLY_EMBED_URL = "https://tally.so/embed/rj4DgR?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1";

export default function ApplyForm() {
  useEffect(() => {
    // Initialize the Tally embed script
    if (window.Tally) {
      window.Tally.loadEmbeds();
    } else {
      const script = document.createElement('script');
      script.src = 'https://tally.so/widgets/embed.js';
      script.async = true;
      script.onload = () => {
        if (window.Tally) window.Tally.loadEmbeds();
      };
      document.body.appendChild(script);
    }
  }, []);

  return (
    <main className="section" style={{ minHeight: '80vh', paddingBottom: '4rem', paddingTop: '3.5rem' }}>
      <div className="container" style={{ maxWidth: '920px' }}>
        
        {/* Header Intro */}
        <div style={{ marginBottom: '2.5rem', textAlign: 'center' }}>
          <div className="dark-pill" style={{ marginBottom: '1.25rem' }}>
            <span className="pill-dot"></span>
            <span>Fall 2026 Cohort Intake &bull; JMIT Radaur</span>
          </div>
          
          <h1 className="hero-title font-serif" style={{ fontSize: 'clamp(2.3rem, 5vw, 3.6rem)', marginBottom: '1rem', lineHeight: 1.15 }}>
            Candidate Application <span className="serif-italic" style={{ color: 'var(--accent-red-bright)' }}>Portal</span>
          </h1>
          
          <p style={{ maxWidth: '640px', margin: '0 auto', fontSize: '1.02rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            Welcome to the official intake portal for <strong>CodeLABS</strong> at <strong>Seth Jai Parkash Mukand Lal Institute of Engineering and Technology (JMIT)</strong>. Submit your candidate information and preferred technical domain below.
          </p>
        </div>

        {/* Claude Card for Tally Embed */}
        <div 
          className="claude-card" 
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-light)',
            borderRadius: '16px',
            padding: '1.5rem',
            position: 'relative',
            boxShadow: 'var(--shadow-card)'
          }}
        >
          {/* Top Live Status Bar */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: '1rem',
            marginBottom: '1rem',
            borderBottom: '1px solid var(--border-light)',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#22c55e',
                display: 'inline-block',
                boxShadow: '0 0 10px rgba(34, 197, 94, 0.7)'
              }}></span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                Intakes Open &bull; Commencing September 2026
              </span>
            </div>
            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              Secure Form Powered by Tally
            </span>
          </div>

          {/* Tally Responsive Iframe */}
          <iframe
            data-tally-src={TALLY_EMBED_URL}
            loading="lazy"
            width="100%"
            height="700"
            frameBorder="0"
            marginHeight="0"
            marginWidth="0"
            title="CodeLABS Candidate Application • JMIT Radaur"
            style={{
              border: 'none',
              width: '100%',
              minHeight: '600px',
              background: 'transparent'
            }}
          ></iframe>
        </div>

        {/* Fallback Direct Link */}
        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
            Prefer filling this externally? You can also{' '}
            <a 
              href="https://tally.so/r/rj4DgR" 
              target="_blank" 
              rel="noopener noreferrer"
              style={{ color: 'var(--accent-red-bright)', textDecoration: 'underline' }}
            >
              open the form directly on Tally &rarr;
            </a>
          </p>
        </div>

      </div>
    </main>
  );
}

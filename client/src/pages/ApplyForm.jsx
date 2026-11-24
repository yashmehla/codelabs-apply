import React, { useEffect } from 'react';

const TALLY_EMBED_URL = "https://tally.so/embed/e5aP7o?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1";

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
    <main className="section" style={{ minHeight: '82vh', paddingBottom: '4.5rem', paddingTop: '3.5rem' }}>
      <div className="container" style={{ maxWidth: '920px' }}>
        
        {/* Header Intro */}
        <div style={{ marginBottom: '2.5rem', textAlign: 'center' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.6rem',
            fontSize: '0.78rem',
            fontFamily: 'var(--font-mono)',
            color: 'var(--accent-ice)',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            marginBottom: '1rem',
            fontWeight: 500
          }}>
            <span style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: '#38bdf8',
              boxShadow: '0 0 8px rgba(56, 189, 248, 0.9)',
              display: 'inline-block'
            }}></span>
            <span>CodeLABS &bull; Winter 2K27 Intake &bull; JMIT Radaur</span>
          </div>
          
          <h1 className="hero-title font-serif" style={{ fontSize: 'clamp(2.4rem, 5.2vw, 3.8rem)', marginBottom: '1rem', lineHeight: 1.15 }}>
            Candidate Application <span className="serif-italic" style={{ color: 'var(--accent-red-bright)' }}>Portal</span>
          </h1>
          
          <p style={{ maxWidth: '660px', margin: '0 auto', fontSize: '1.02rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            Welcome to the official intake portal for <strong>CodeLABS</strong> at <strong>Seth Jai Parkash Mukand Lal Institute of Engineering and Technology (JMIT)</strong>. Submit your candidate credentials and technical domain preference for the <strong>Winter 2K27</strong> intake below.
          </p>
        </div>

        {/* Frosted Winter Card for Tally Embed */}
        <div 
          className="claude-card" 
          style={{
            padding: '1.5rem',
            position: 'relative'
          }}
        >
          {/* Top Live Status Bar */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: '1rem',
            marginBottom: '1rem',
            borderBottom: '1px solid rgba(186, 230, 253, 0.1)',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <span className="pulse-indicator-emerald"></span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-primary)', fontWeight: 600, letterSpacing: '0.01em' }}>
                Intakes Open &bull; CodeLABS Hirings Winter 2K27
              </span>
            </div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              Secure Form &bull; Powered by Tally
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
            title="CodeLABS Candidate Application Winter 2K27 • JMIT Radaur"
            style={{
              border: 'none',
              width: '100%',
              minHeight: '600px',
              background: 'transparent'
            }}
          ></iframe>
        </div>
      </div>
    </main>
  );
}

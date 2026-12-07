import React, { useEffect } from 'react';
import { DEFAULT_COHORT_CONFIG, getTallyEmbedUrl } from '../config/cohort';

export default function ApplyForm({ cohortConfig = DEFAULT_COHORT_CONFIG }) {
  const { cohortName, tallyFormId, intakesOpen } = cohortConfig;
  const tallyEmbedUrl = getTallyEmbedUrl(tallyFormId);

  useEffect(() => {
    if (!intakesOpen) return;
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
  }, [tallyEmbedUrl, intakesOpen]);

  return (
    <main className="section" style={{ minHeight: '82vh', paddingBottom: '4.5rem', paddingTop: '3.5rem' }}>
      <div className="container" style={{ maxWidth: '920px' }}>
        
        {/* Header Intro */}
        <div style={{ marginBottom: '2.5rem', textAlign: 'center' }}>
          <h1 className="hero-title font-serif" style={{ fontSize: 'clamp(2.4rem, 5.2vw, 3.8rem)', marginBottom: '1rem', lineHeight: 1.15 }}>
            Candidate Application <span className="serif-italic" style={{ color: 'var(--accent-red-bright)' }}>Portal</span>
          </h1>
          
          <p style={{ maxWidth: '660px', margin: '0 auto', fontSize: '1.02rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            Welcome to the official intake portal for <strong>CodeLABS</strong> at <strong>Seth Jai Parkash Mukand Lal Institute of Engineering and Technology (JMIT)</strong>. Submit your candidate credentials and technical domain preference for the <strong>{cohortName}</strong> intake below.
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
            alignItems: 'center',
            paddingBottom: '0.9rem',
            marginBottom: '1rem',
            borderBottom: '1px solid rgba(186, 230, 253, 0.1)',
            gap: '0.65rem'
          }}>
            {intakesOpen ? (
              <>
                <span className="pulse-indicator-emerald"></span>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-primary)', fontWeight: 600, letterSpacing: '0.01em' }}>
                  Intakes Open &bull; CodeLABS Hirings {cohortName}
                </span>
              </>
            ) : (
              <>
                <span style={{
                  width: '9px',
                  height: '9px',
                  borderRadius: '50%',
                  background: '#f43f5e',
                  display: 'inline-block',
                  boxShadow: '0 0 10px rgba(244, 63, 94, 0.75)'
                }}></span>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-primary)', fontWeight: 600, letterSpacing: '0.01em' }}>
                  Intakes Closed &bull; CodeLABS Hirings {cohortName}
                </span>
              </>
            )}
          </div>

          {intakesOpen ? (
            <iframe
              key={tallyEmbedUrl}
              data-tally-src={tallyEmbedUrl}
              loading="lazy"
              width="100%"
              height="700"
              frameBorder="0"
              marginHeight="0"
              marginWidth="0"
              title={`CodeLABS Candidate Application ${cohortName} • JMIT Radaur`}
              style={{
                border: 'none',
                width: '100%',
                minHeight: '600px',
                background: 'transparent'
              }}
            ></iframe>
          ) : (
            <div style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
              <h2 className="font-serif" style={{ fontSize: '1.75rem', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
                Applications for {cohortName} are now closed
              </h2>
              <p style={{ color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto', fontSize: '0.95rem', lineHeight: 1.6 }}>
                Thank you for your interest in CodeLABS. Follow our official channels for announcements regarding the next hiring cohort.
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

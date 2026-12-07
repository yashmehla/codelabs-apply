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
    <main className="section apply-section">
      <div className="container" style={{ maxWidth: '900px' }}>
        
        {/* Header Intro */}
        <div className="apply-hero">
          <h1 className="hero-title font-serif" style={{ fontSize: 'clamp(2.1rem, 5vw, 3.5rem)', marginBottom: '0.75rem', lineHeight: 1.12 }}>
            Candidate Application <span className="serif-italic" style={{ color: 'var(--accent-red-bright)' }}>Portal</span>
          </h1>
          
          <p className="apply-subtitle">
            Official intake portal for <strong>CodeLABS</strong> at <strong>JMIT Radaur</strong> &mdash; <strong>{cohortName}</strong>.
          </p>
        </div>

        {/* Frosted Card for Tally Embed */}
        <div className="claude-card apply-card">
          {/* Top Live Status Bar */}
          <div className="apply-status-bar">
            {intakesOpen ? (
              <>
                <span className="status-dot is-open"></span>
                <span className="apply-status-text">
                  Intakes Open &bull; CodeLABS Hirings {cohortName}
                </span>
              </>
            ) : (
              <>
                <span className="status-dot is-closed"></span>
                <span className="apply-status-text">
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

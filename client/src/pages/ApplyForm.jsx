import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DEFAULT_COHORT_CONFIG, getIntakeState, getTallyEmbedUrl } from '../config/cohort';
import { formatIstDateTime } from '../utils/istTime';

function formatOpeningDate(iso) {
  return formatIstDateTime(iso, '');
}

export default function ApplyForm({ cohortConfig = DEFAULT_COHORT_CONFIG, configLoading = false }) {
  const { cohortName, tallyFormId, intakeStartAt } = cohortConfig;
  const intakeState = getIntakeState(cohortConfig);
  const tallyEmbedUrl = getTallyEmbedUrl(tallyFormId);
  const [formReady, setFormReady] = useState(false);

  useEffect(() => {
    setFormReady(false);
  }, [tallyEmbedUrl, intakeState, configLoading]);

  useEffect(() => {
    if (configLoading || intakeState !== 'open') return undefined;

    const handleMessage = (event) => {
      if (typeof event.data !== 'string') return;
      if (event.data.startsWith('[iFrameSizer]')) {
        // Wait a tick for iframeResizer to apply the updated height
        requestAnimationFrame(() => setFormReady(true));
        return;
      }
      try {
        const parsed = JSON.parse(event.data);
        if (parsed?.event === 'Tally.FormLoaded') {
          setFormReady(true);
        }
      } catch {
        // Ignore non-JSON postMessages
      }
    };

    window.addEventListener('message', handleMessage);
    const fallbackTimer = setTimeout(() => setFormReady(true), 4500);

    const loadTally = () => {
      if (window.Tally && typeof window.Tally.loadEmbeds === 'function') {
        window.Tally.loadEmbeds();
        return true;
      }
      return false;
    };

    if (loadTally()) {
      return () => {
        window.removeEventListener('message', handleMessage);
        clearTimeout(fallbackTimer);
      };
    }

    const existingScript = document.querySelector('script[src*="tally.so/widgets/embed.js"]');
    if (existingScript) {
      existingScript.addEventListener('load', loadTally);
      const timer = setInterval(() => {
        if (loadTally()) clearInterval(timer);
      }, 200);
      return () => {
        window.removeEventListener('message', handleMessage);
        clearTimeout(fallbackTimer);
        existingScript.removeEventListener('load', loadTally);
        clearInterval(timer);
      };
    }

    const script = document.createElement('script');
    script.src = 'https://tally.so/widgets/embed.js';
    script.async = true;
    script.onload = loadTally;
    document.body.appendChild(script);
    return () => {
      window.removeEventListener('message', handleMessage);
      clearTimeout(fallbackTimer);
    };
  }, [tallyEmbedUrl, intakeState, configLoading]);

  return (
    <main className="section apply-section">
      <div className="container" style={{ maxWidth: '900px' }}>
        
        {/* Header Intro */}
        <div className="apply-hero">
          <h1
            className="hero-title"
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              letterSpacing: '-0.03em',
              fontSize: 'clamp(2.1rem, 5vw, 3.4rem)',
              marginBottom: '0.7rem',
              lineHeight: 1.1
            }}
          >
            Candidate Application <span style={{ color: 'var(--accent-red-bright)' }}>Portal</span>
          </h1>
          
          <p className="apply-subtitle">
            Official intake portal for <strong>CodeLABS</strong> at <strong>JMIT Radaur</strong> &bull; <strong>{cohortName}</strong>.
          </p>
          <div style={{ marginTop: '0.85rem' }}>
            <Link
              to="/status"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.88rem',
                fontWeight: 500,
                color: '#93c5fd',
                textDecoration: 'none'
              }}
            >
              Already applied? Check your status &rarr;
            </Link>
          </div>
        </div>

        {/* Frosted Card for Tally Embed */}
        <div className="claude-card apply-card">
          {/* Top Live Status Bar */}
          <div className="apply-status-bar">
            {configLoading ? (
              <>
                <span className="status-dot" style={{ background: '#a1a1aa' }}></span>
                <span className="apply-status-text">
                  Checking intake status &bull; CodeLABS Hirings {cohortName}
                </span>
              </>
            ) : intakeState === 'open' ? (
              <>
                <span className="status-dot is-open"></span>
                <span className="apply-status-text">
                  Intakes Open &bull; CodeLABS Hirings {cohortName}
                </span>
              </>
            ) : intakeState === 'upcoming' ? (
              <>
                <span className="status-dot" style={{ background: '#fbbf24' }}></span>
                <span className="apply-status-text">
                  Not Open Yet &bull; Opens {formatOpeningDate(intakeStartAt)}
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

          {configLoading ? (
            <div className="apply-closed-state" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
              <div style={{
                display: 'inline-block',
                width: '30px',
                height: '30px',
                border: '3px solid rgba(255, 255, 255, 0.12)',
                borderTopColor: '#fafafa',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
                marginBottom: '1rem'
              }} />
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
                Checking live cohort status...
              </p>
            </div>
          ) : intakeState === 'open' ? (
            <div style={{ position: 'relative', minHeight: formReady ? undefined : '420px' }}>
              {!formReady && (
                <div className="apply-closed-state" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
                  <div style={{
                    display: 'inline-block',
                    width: '30px',
                    height: '30px',
                    border: '3px solid rgba(255, 255, 255, 0.12)',
                    borderTopColor: '#fafafa',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite',
                    marginBottom: '1rem'
                  }} />
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
                    Loading application form...
                  </p>
                </div>
              )}
              <iframe
                key={tallyEmbedUrl}
                src={tallyEmbedUrl}
                loading="eager"
                width="100%"
                height="700"
                frameBorder="0"
                marginHeight="0"
                marginWidth="0"
                title={`CodeLABS Candidate Application ${cohortName} • JMIT Radaur`}
                onLoad={() => {
                  if (window.Tally && typeof window.Tally.loadEmbeds === 'function') {
                    window.Tally.loadEmbeds();
                  }
                }}
                style={{
                  border: 'none',
                  width: '100%',
                  minHeight: '600px',
                  background: 'transparent',
                  colorScheme: 'light',
                  opacity: formReady ? 1 : 0,
                  position: formReady ? 'relative' : 'absolute',
                  top: 0,
                  left: 0,
                  pointerEvents: formReady ? 'auto' : 'none',
                  transition: 'opacity 0.2s ease'
                }}
              ></iframe>
            </div>
          ) : intakeState === 'upcoming' ? (
            <div style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '-0.02em', fontSize: '1.75rem', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
                Applications for {cohortName} are not open yet
              </h2>
              <p style={{ color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto', fontSize: '0.95rem', lineHeight: 1.6 }}>
                The application window opens on <strong>{formatOpeningDate(intakeStartAt)}</strong>. Please check back then to submit your application.
              </p>
            </div>
          ) : (
            <div style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '-0.02em', fontSize: '1.75rem', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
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

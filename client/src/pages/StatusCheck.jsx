import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DEFAULT_COHORT_CONFIG } from '../config/cohort';
import { formatIstDateTime } from '../utils/istTime';

const TIMELINE_STEPS = [
  { step: 1, title: 'Submitted' },
  { step: 2, title: 'Under Review' },
  { step: 3, title: 'Shortlisted' },
  { step: 4, title: 'Final Decision' }
];

const TONE_COLORS = {
  neutral: {
    badgeBg: 'rgba(56, 189, 248, 0.12)',
    badgeBorder: 'rgba(56, 189, 248, 0.28)',
    badgeText: '#bae6fd',
    dot: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.28)',
    calloutBg: 'rgba(56, 189, 248, 0.06)',
    calloutBorder: 'rgba(56, 189, 248, 0.2)'
  },
  warning: {
    badgeBg: 'rgba(245, 158, 11, 0.15)',
    badgeBorder: 'rgba(245, 158, 11, 0.38)',
    badgeText: '#fcd34d',
    dot: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.32)',
    calloutBg: 'rgba(245, 158, 11, 0.08)',
    calloutBorder: 'rgba(245, 158, 11, 0.26)'
  },
  info: {
    badgeBg: 'rgba(56, 189, 248, 0.14)',
    badgeBorder: 'rgba(56, 189, 248, 0.34)',
    badgeText: '#7dd3fc',
    dot: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.3)',
    calloutBg: 'rgba(56, 189, 248, 0.08)',
    calloutBorder: 'rgba(56, 189, 248, 0.24)'
  },
  success: {
    badgeBg: 'rgba(16, 185, 129, 0.15)',
    badgeBorder: 'rgba(16, 185, 129, 0.38)',
    badgeText: '#6ee7b7',
    dot: '#10b981',
    glow: 'rgba(16, 185, 129, 0.32)',
    calloutBg: 'rgba(16, 185, 129, 0.08)',
    calloutBorder: 'rgba(16, 185, 129, 0.25)'
  },
  danger: {
    badgeBg: 'rgba(244, 63, 94, 0.15)',
    badgeBorder: 'rgba(244, 63, 94, 0.36)',
    badgeText: '#fda4af',
    dot: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.3)',
    calloutBg: 'rgba(244, 63, 94, 0.08)',
    calloutBorder: 'rgba(244, 63, 94, 0.24)'
  }
};

export default function StatusCheck({ cohortConfig = DEFAULT_COHORT_CONFIG }) {
  const [searchParams] = useSearchParams();
  const queryId = (searchParams.get('id') || '').trim();
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!queryId) return undefined;
    let cancelled = false;
    setLoading(true);
    setError('');
    fetch('/api/public/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: queryId })
    })
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (!ok || !data.success) {
          setResult(null);
          setError(data.message || 'No matching application found.');
        } else {
          setResult(data.application);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResult(null);
          setError('Unable to reach the status server. Please try again.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [queryId]);

  const cohortName = cohortConfig?.cohortName || DEFAULT_COHORT_CONFIG.cohortName;

  const handlePhoneChange = (e) => {
    const raw = e.target.value;
    let digits = raw.replace(/\D/g, '');
    if (raw.trimStart().startsWith('+91') || (digits.startsWith('91') && digits.length > 10)) {
      digits = digits.slice(2);
    }
    if (digits.startsWith('0') && digits.length > 10) {
      digits = digits.slice(1);
    }
    digits = digits.slice(0, 10);
    setPhone(digits ? `+91 ${digits}` : '+91 ');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/public/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), phone: phone.trim() })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setResult(null);
        setError(data.message || 'No matching application found.');
      } else {
        setResult(data.application);
      }
    } catch {
      setResult(null);
      setError('Unable to reach the status server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const stage = result?.stage;
  const palette = TONE_COLORS[stage?.tone] || TONE_COLORS.neutral;
  const isRejected = stage?.key === 'not_shortlisted' || stage?.key === 'not_selected';

  return (
    <main className="section apply-section">
      <div className="container" style={{ maxWidth: '760px' }}>
        <div className="apply-hero">
          <h1
            className="hero-title"
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              letterSpacing: '-0.03em',
              fontSize: 'clamp(2rem, 5vw, 3.1rem)',
              marginBottom: '0.7rem',
              lineHeight: 1.1
            }}
          >
            Application <span style={{ color: 'var(--accent-red-bright)' }}>Status</span>
          </h1>
          <p className="apply-subtitle">
            Enter the exact email address and mobile number you used during submission to track your {cohortName} status.
          </p>
        </div>

        <div className="claude-card apply-card" style={{ marginBottom: '1.25rem' }}>
          <div className="apply-status-bar">
            <span className="status-dot is-open" />
            <span className="apply-status-text">
              Status Lookup &bull; CodeLABS {cohortName}
            </span>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
              <div>
                <label
                  htmlFor="status-email"
                  style={{
                    display: 'block',
                    fontSize: '0.78rem',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--text-secondary)',
                    marginBottom: '0.4rem'
                  }}
                >
                  Email Address
                </label>
                <input
                  id="status-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@jmit.ac.in"
                  autoComplete="email"
                  style={{
                    width: '100%',
                    padding: '0.7rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid rgba(186, 230, 253, 0.16)',
                    background: 'rgba(15, 23, 42, 0.72)',
                    color: 'var(--text-primary)',
                    fontSize: '16px',
                    outline: 'none'
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="status-phone"
                  style={{
                    display: 'block',
                    fontSize: '0.78rem',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--text-secondary)',
                    marginBottom: '0.4rem'
                  }}
                >
                  Mobile Number
                </label>
                <input
                  id="status-phone"
                  type="tel"
                  inputMode="numeric"
                  required
                  value={phone}
                  onFocus={() => {
                    if (!phone) setPhone('+91 ');
                  }}
                  onBlur={() => {
                    if (phone.trim() === '+91') setPhone('');
                  }}
                  onChange={handlePhoneChange}
                  placeholder="+91 9876543210"
                  autoComplete="tel"
                  maxLength={14}
                  style={{
                    width: '100%',
                    padding: '0.7rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid rgba(186, 230, 253, 0.16)',
                    background: 'rgba(15, 23, 42, 0.72)',
                    color: 'var(--text-primary)',
                    fontSize: '16px',
                    outline: 'none'
                  }}
                />
              </div>
            </div>

            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Note: Status tracking is available for <strong>Winter 2K27</strong> and subsequent cohorts only. Applications from earlier cycles are not available here.
            </p>

            {error && (
              <div
                role="alert"
                style={{
                  padding: '0.75rem 0.9rem',
                  borderRadius: '8px',
                  background: 'rgba(244, 63, 94, 0.12)',
                  border: '1px solid rgba(244, 63, 94, 0.3)',
                  color: '#fda4af',
                  fontSize: '0.88rem'
                }}
              >
                {error}
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginTop: '0.15rem' }}>
              <Link
                to="/"
                style={{
                  fontSize: '0.84rem',
                  color: 'var(--text-secondary)',
                  textDecoration: 'none'
                }}
              >
                &larr; Back to Application Portal
              </Link>
              <button
                type="submit"
                disabled={loading}
                className="btn-white btn-sm"
                style={{
                  padding: '0.65rem 1.35rem',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  cursor: loading ? 'wait' : 'pointer',
                  opacity: loading ? 0.75 : 1
                }}
              >
                {loading ? 'Checking...' : 'Check Status'}
              </button>
            </div>
          </form>
        </div>

        {result && stage && (
          <div
            className="claude-card apply-card"
            style={{
              borderTop: `3px solid ${palette.dot}`,
              boxShadow: `0 18px 42px rgba(2, 6, 16, 0.65), 0 0 28px -12px ${palette.glow}`
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  APPLICATION ID: <span style={{ color: '#7dd3fc', fontWeight: 600 }}>{result.applicationId}</span>
                </div>
                <h2 style={{ margin: 0, fontSize: '1.4rem', fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                  {result.candidateName || `${result.cohortName} Application`}
                </h2>
              </div>

              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.42rem 0.9rem',
                  borderRadius: '9999px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  background: palette.badgeBg,
                  border: `1px solid ${palette.badgeBorder}`,
                  color: palette.badgeText,
                  boxShadow: `0 0 16px -4px ${palette.glow}`
                }}
              >
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: palette.dot,
                    boxShadow: `0 0 0 3px ${palette.badgeBg}`
                  }}
                />
                {stage.label}
              </span>
            </div>

            <div
              style={{
                margin: '0 0 1.25rem',
                padding: '0.85rem 1rem',
                borderRadius: '10px',
                background: palette.calloutBg,
                border: `1px solid ${palette.calloutBorder}`,
                color: 'var(--text-primary)',
                fontSize: '0.9rem',
                lineHeight: 1.55
              }}
            >
              {stage.description}
            </div>

            {/* Vertical Milestone Timeline (mobile-first, no dangling line) */}
            <div style={{ display: 'flex', flexDirection: 'column', marginBottom: '1.25rem' }}>
              {TIMELINE_STEPS.map((item, idx) => {
                const isLast = idx === TIMELINE_STEPS.length - 1;
                const isCompleted = stage.step > item.step || (stage.step === 4 && !isRejected);
                const isCurrent = stage.step === item.step;
                const isReached = stage.step >= item.step;
                const stepColor = isCurrent
                  ? palette.dot
                  : isCompleted
                    ? '#10b981'
                    : 'rgba(148, 163, 184, 0.28)';
                const stepTime =
                  stage.stepTimestamps?.[item.step] ||
                  (item.step === 1 ? result.submittedAt : isCurrent ? stage.updatedAt : null);
                const displayTitle = isCurrent ? stage.label : item.title;

                return (
                  <div key={item.step} style={{ display: 'flex', gap: '0.85rem', alignItems: 'stretch' }}>
                    {/* Left Node + Connector */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '24px', flexShrink: 0 }}>
                      <span
                        style={{
                          width: '22px',
                          height: '22px',
                          borderRadius: '50%',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          fontFamily: 'var(--font-mono)',
                          background: isReached ? stepColor : 'rgba(15, 23, 42, 0.85)',
                          color: isReached ? '#060913' : 'var(--text-muted)',
                          border: isReached ? 'none' : '1px solid rgba(148, 163, 184, 0.3)',
                          boxShadow: isCurrent ? `0 0 0 4px ${palette.badgeBg}` : 'none',
                          flexShrink: 0
                        }}
                      >
                        {isCompleted ? '✓' : item.step}
                      </span>
                      {!isLast && (
                        <div
                          style={{
                            width: '2px',
                            flex: 1,
                            minHeight: '20px',
                            margin: '4px 0',
                            borderRadius: '9999px',
                            background: stage.step > item.step ? '#10b981' : 'rgba(148, 163, 184, 0.18)'
                          }}
                        />
                      )}
                    </div>

                    {/* Right Milestone Content */}
                    <div
                      style={{
                        flex: 1,
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'baseline',
                        justifyContent: 'space-between',
                        gap: '0.25rem 0.75rem',
                        paddingBottom: isLast ? 0 : '1rem'
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.92rem',
                          fontWeight: isCurrent ? 600 : isReached ? 500 : 400,
                          color: isCurrent ? palette.badgeText : isReached ? 'var(--text-primary)' : 'var(--text-muted)'
                        }}
                      >
                        {displayTitle}
                      </span>
                      {isReached && stepTime ? (
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontFamily: 'var(--font-mono)',
                            color: 'var(--text-muted)',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {formatIstDateTime(stepTime, '')}
                        </span>
                      ) : !isReached ? (
                        <span
                          style={{
                            fontSize: '0.73rem',
                            fontFamily: 'var(--font-mono)',
                            color: 'rgba(148, 163, 184, 0.5)'
                          }}
                        >
                          Pending
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Metadata Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '0.75rem',
                padding: '0.9rem',
                borderRadius: '10px',
                background: 'rgba(15, 23, 42, 0.55)',
                border: '1px solid rgba(186, 230, 253, 0.08)'
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>COHORT</div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500, marginTop: '0.15rem' }}>
                  {result.cohortName}
                </div>
              </div>
              {result.domain && (
                <div>
                  <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>DOMAIN</div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500, marginTop: '0.15rem' }}>
                    {result.domain}
                  </div>
                </div>
              )}
              {result.submittedAt && (
                <div>
                  <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>SUBMITTED AT</div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500, marginTop: '0.15rem' }}>
                    {formatIstDateTime(result.submittedAt, '')}
                  </div>
                </div>
              )}
            </div>

            {stage.interviewDetails && (stage.interviewDetails.date || stage.interviewDetails.time || stage.interviewDetails.venue) && (
              <div
                style={{
                  marginTop: '0.9rem',
                  padding: '0.9rem',
                  borderRadius: '10px',
                  background: 'rgba(16, 185, 129, 0.08)',
                  border: '1px solid rgba(16, 185, 129, 0.24)'
                }}
              >
                <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: '#6ee7b7', fontWeight: 600, marginBottom: '0.4rem' }}>
                  INTERVIEW SCHEDULE
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                  {stage.interviewDetails.date && <span><strong>Date:</strong> {stage.interviewDetails.date}</span>}
                  {stage.interviewDetails.time && <span><strong>Time:</strong> {stage.interviewDetails.time}</span>}
                  {stage.interviewDetails.venue && <span><strong>Venue:</strong> {stage.interviewDetails.venue}</span>}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

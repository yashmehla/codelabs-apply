import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DEFAULT_COHORT_CONFIG } from '../config/cohort';
import { formatIstDateTime } from '../utils/istTime';

const TIMELINE_STEPS = [
  { step: 1, title: 'Submitted' },
  { step: 2, title: 'Under Review' },
  { step: 3, title: 'Shortlisted' },
  { step: 4, title: 'Interview Scheduled' },
  { step: 5, title: 'Final Decision' }
];

const ACTIVE_NEXT_NOTE = {
  submitted: 'Next: Initial review by the hiring team.',
  under_review: 'In progress — updates will be sent to your email.',
  shortlisted: 'Next: Interview schedule will be emailed.',
  interview_scheduled: 'Next: Attend your scheduled interview at the venue.',
  attendance_marked: 'Checked in — final decision will be emailed.',
  final_review: 'In progress — final decision will be emailed.'
};

const TONE_COLORS = {
  neutral: { text: '#bae6fd', dot: '#38bdf8' },
  warning: { text: '#fcd34d', dot: '#f59e0b' },
  info: { text: '#7dd3fc', dot: '#38bdf8' },
  success: { text: '#6ee7b7', dot: '#10b981' },
  danger: { text: '#fda4af', dot: '#f43f5e' }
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
  const isTerminal = isRejected || stage?.key === 'selected';
  const nextNote = ACTIVE_NEXT_NOTE[stage?.key] || '';
  const reachedSteps = stage ? TIMELINE_STEPS.filter((item) => stage.step >= item.step) : [];

  return (
    <main className="section apply-section">
      <div className="container status-shell">
        <div className="apply-hero" style={{ marginBottom: '1.35rem' }}>
          <h1
            className="hero-title"
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              letterSpacing: '-0.03em',
              fontSize: 'clamp(2rem, 5vw, 3rem)',
              marginBottom: '0.45rem',
              lineHeight: 1.1
            }}
          >
            Application <span style={{ color: 'var(--accent-red-bright)' }}>Status</span>
          </h1>
          <p className="apply-subtitle" style={{ fontSize: '0.94rem' }}>
            {cohortName} &amp; Fall 2K26 Phase 2 &bull; Enter the email and mobile number used during submission
          </p>
        </div>

        {(!queryId || error) && (
          <div className="claude-card status-lookup-card" style={{ marginBottom: result ? '1.15rem' : 0 }}>
            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
              <div className="status-form-grid">
                <div>
                  <label htmlFor="status-email" className="status-field-label">
                    EMAIL ADDRESS
                  </label>
                  <input
                    id="status-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@jmit.ac.in"
                    autoComplete="email"
                    className="status-input"
                  />
                </div>

                <div>
                  <label htmlFor="status-phone" className="status-field-label">
                    MOBILE NUMBER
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
                    className="status-input"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-white status-submit-btn"
                  style={{
                    cursor: loading ? 'wait' : 'pointer',
                    opacity: loading ? 0.75 : 1
                  }}
                >
                  {loading ? 'Checking...' : 'Track Status'}
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  style={{
                    padding: '0.7rem 0.9rem',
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
            </form>
          </div>
        )}

        {loading && !result && (
          <div className="claude-card status-dossier-card" style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.94rem' }}>
            Fetching application status...
          </div>
        )}

        {result && stage && (
          <div className="claude-card status-dossier-card">
            <div className="status-dossier-head">
              <div>
                <h2 className="status-candidate-name">
                  {result.candidateName || `${result.cohortName} Application`}
                </h2>
                <div className="status-submeta">
                  {result.cohortName}
                </div>
              </div>

              <span className="status-indicator" style={{ color: palette.text }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: palette.dot }} />
                {stage.label}
              </span>
            </div>

            <div className="status-dossier-grid" style={{ paddingTop: '1.15rem' }}>
              {/* Left Column: Summary + Reached Milestone Log */}
              <div>
                <p style={{ margin: '0 0 1.25rem', color: 'var(--text-secondary)', fontSize: '0.96rem', lineHeight: 1.6 }}>
                  {stage.description}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {reachedSteps.map((item, idx) => {
                    const isLast = idx === reachedSteps.length - 1;
                    const isCompleted = stage.step > item.step || (stage.step === 5 && !isRejected);
                    const isCurrent = stage.step === item.step;
                    const stepTime =
                      stage.stepTimestamps?.[item.step] ||
                      (item.step === 1 ? result.submittedAt : isCurrent ? stage.updatedAt : null);
                    const displayTitle = isCurrent ? stage.label : item.title;

                    const nodeStyle = isCurrent && !isTerminal
                      ? {
                          background: 'rgba(15, 23, 42, 0.9)',
                          color: palette.text,
                          border: `2px solid ${palette.dot}`
                        }
                      : isCurrent && isTerminal
                        ? {
                            background: palette.dot,
                            color: '#060913',
                            border: 'none'
                          }
                        : {
                            background: 'rgba(148, 163, 184, 0.14)',
                            color: '#cbd5e1',
                            border: '1px solid rgba(148, 163, 184, 0.28)'
                          };

                    return (
                      <div key={item.step} style={{ display: 'flex', gap: '0.85rem', alignItems: 'stretch' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '24px', flexShrink: 0 }}>
                          <span
                            className={isCurrent && !isTerminal ? 'status-active-ring' : undefined}
                            style={{
                              width: '24px',
                              height: '24px',
                              borderRadius: '50%',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              ...nodeStyle
                            }}
                          >
                            {isCurrent && isRejected ? (
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                              </svg>
                            ) : isCompleted || !isCurrent ? (
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            ) : (
                              <span
                                style={{
                                  width: '8px',
                                  height: '8px',
                                  borderRadius: '50%',
                                  background: palette.dot
                                }}
                              />
                            )}
                          </span>
                          {!isLast && (
                            <div
                              style={{
                                width: '1.5px',
                                flex: 1,
                                minHeight: '18px',
                                margin: '4px 0',
                                background: 'rgba(148, 163, 184, 0.28)'
                              }}
                            />
                          )}
                        </div>

                        <div
                          style={{
                            flex: 1,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.15rem',
                            paddingTop: '0.05rem',
                            paddingBottom: isLast ? 0 : '0.95rem'
                          }}
                        >
                          <span
                            style={{
                              fontSize: '0.98rem',
                              fontWeight: isCurrent ? 600 : 400,
                              color: isCurrent ? palette.text : 'var(--text-secondary)',
                              lineHeight: 1.35
                            }}
                          >
                            {displayTitle}
                          </span>
                          {stepTime && (
                            <span style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                              {formatIstDateTime(stepTime, '')}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {nextNote && (
                  <div
                    style={{
                      marginTop: '1rem',
                      paddingTop: '0.8rem',
                      borderTop: '1px solid rgba(186, 230, 253, 0.08)',
                      fontSize: '0.84rem',
                      color: 'var(--text-muted)',
                      lineHeight: 1.5
                    }}
                  >
                    {nextNote}
                  </div>
                )}
              </div>

              {/* Right Column: Bento Details Dossier */}
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div className="status-bento-box" style={{ flex: 1 }}>
                  <div className="status-bento-row">
                    <div className="status-bento-k">APPLICATION ID</div>
                    <div className="status-bento-v" style={{ fontFamily: 'var(--font-mono)', color: '#93c5fd' }}>
                      {result.applicationId}
                    </div>
                  </div>

                  {result.domain && (
                    <div className="status-bento-row">
                      <div className="status-bento-k">DOMAIN</div>
                      <div className="status-bento-v">{result.domain}</div>
                    </div>
                  )}

                  {typeof stage.tokenNumber === 'number' && (
                    <div className="status-bento-row">
                      <div className="status-bento-k">INTERVIEW QUEUE</div>
                      <div className="status-bento-v" style={{ fontFamily: 'var(--font-mono)', color: '#6ee7b7', fontWeight: 600 }}>
                        Token #{stage.tokenNumber}
                      </div>
                    </div>
                  )}

                  {stage.interviewDetails && (stage.interviewDetails.date || stage.interviewDetails.time || stage.interviewDetails.venue) && (
                    <div className="status-bento-row">
                      <div className="status-bento-k" style={{ color: '#6ee7b7' }}>INTERVIEW SCHEDULE</div>
                      <div className="status-bento-v" style={{ display: 'grid', gap: '0.2rem' }}>
                        {stage.interviewDetails.date && <div><strong>Date:</strong> {stage.interviewDetails.date}</div>}
                        {stage.interviewDetails.time && <div><strong>Time:</strong> {stage.interviewDetails.time}</div>}
                        {stage.interviewDetails.venue && <div><strong>Venue:</strong> {stage.interviewDetails.venue}</div>}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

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

const NEXT_STEP_HINT = {
  submitted: 'Our hiring team will begin reviewing your application shortly.',
  under_review: 'You will receive an email once your initial review is complete.',
  shortlisted: 'Interview date, venue, and your QR pass will be emailed soon.',
  interview_scheduled: 'Carry your email QR pass to the venue 10 minutes before your slot.',
  attendance_marked: 'You are checked in. Final results will be emailed after interviews wrap up.',
  final_review: 'Interview evaluations are being finalized. Results will be emailed soon.',
  selected: 'Check your email inbox for onboarding instructions.',
  not_shortlisted: 'Keep building and feel free to apply in the next cohort.',
  not_selected: 'Thank you for interviewing. Watch out for our upcoming open events.'
};

const TONE_COLORS = {
  neutral: {
    badgeBg: 'rgba(56, 189, 248, 0.12)',
    badgeBorder: 'rgba(56, 189, 248, 0.28)',
    badgeText: '#bae6fd',
    dot: '#38bdf8'
  },
  warning: {
    badgeBg: 'rgba(245, 158, 11, 0.14)',
    badgeBorder: 'rgba(245, 158, 11, 0.34)',
    badgeText: '#fcd34d',
    dot: '#f59e0b'
  },
  info: {
    badgeBg: 'rgba(56, 189, 248, 0.14)',
    badgeBorder: 'rgba(56, 189, 248, 0.34)',
    badgeText: '#7dd3fc',
    dot: '#38bdf8'
  },
  success: {
    badgeBg: 'rgba(16, 185, 129, 0.14)',
    badgeBorder: 'rgba(16, 185, 129, 0.34)',
    badgeText: '#6ee7b7',
    dot: '#10b981'
  },
  danger: {
    badgeBg: 'rgba(244, 63, 94, 0.14)',
    badgeBorder: 'rgba(244, 63, 94, 0.34)',
    badgeText: '#fda4af',
    dot: '#f43f5e'
  }
};

export default function StatusCheck({ cohortConfig = DEFAULT_COHORT_CONFIG }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryId = (searchParams.get('id') || '').trim();
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [showLookup, setShowLookup] = useState(!queryId);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!queryId) {
      setShowLookup(true);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    setError('');
    setShowLookup(false);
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
          setShowLookup(true);
        } else {
          setResult(data.application);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResult(null);
          setError('Unable to reach the status server. Please try again.');
          setShowLookup(true);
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
        setShowLookup(false);
      }
    } catch {
      setResult(null);
      setError('Unable to reach the status server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyStatusLink = async () => {
    if (!result?.applicationId) return;
    const url = `${window.location.origin}/status?id=${encodeURIComponent(result.applicationId)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleResetLookup = () => {
    if (queryId) {
      setSearchParams({});
    }
    setShowLookup(true);
    setError('');
  };

  const stage = result?.stage;
  const palette = TONE_COLORS[stage?.tone] || TONE_COLORS.neutral;
  const isRejected = stage?.key === 'not_shortlisted' || stage?.key === 'not_selected';
  const nextHint = NEXT_STEP_HINT[stage?.key] || '';

  return (
    <main className="section apply-section">
      <div className="container" style={{ maxWidth: result && !showLookup ? '880px' : '680px' }}>
        <div className="apply-hero" style={{ marginBottom: '1.5rem' }}>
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
            {cohortName} and newer cohorts &bull; Live candidate tracker
          </p>
        </div>

        {(showLookup || !result) && (
          <div className="claude-card apply-card" style={{ padding: '1.35rem', marginBottom: result ? '1.25rem' : 0 }}>
            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '0.75rem', alignItems: 'end' }}>
                <div>
                  <label
                    htmlFor="status-email"
                    style={{
                      display: 'block',
                      fontSize: '0.75rem',
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--text-muted)',
                      marginBottom: '0.35rem'
                    }}
                  >
                    EMAIL USED IN FORM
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
                      height: '44px',
                      padding: '0 0.85rem',
                      borderRadius: '8px',
                      border: '1px solid rgba(186, 230, 253, 0.16)',
                      background: 'rgba(15, 23, 42, 0.65)',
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
                      fontSize: '0.75rem',
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--text-muted)',
                      marginBottom: '0.35rem'
                    }}
                  >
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
                    style={{
                      width: '100%',
                      height: '44px',
                      padding: '0 0.85rem',
                      borderRadius: '8px',
                      border: '1px solid rgba(186, 230, 253, 0.16)',
                      background: 'rgba(15, 23, 42, 0.65)',
                      color: 'var(--text-primary)',
                      fontSize: '16px',
                      outline: 'none'
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-white"
                  style={{
                    height: '44px',
                    padding: '0 1.35rem',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    cursor: loading ? 'wait' : 'pointer',
                    opacity: loading ? 0.75 : 1,
                    width: '100%'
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

            {loading && !result && (
              <div style={{ marginTop: '1.1rem', paddingTop: '1.1rem', borderTop: '1px solid rgba(186, 230, 253, 0.1)', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Fetching application status...
              </div>
            )}
          </div>
        )}

        {result && stage && (
          <div className="claude-card apply-card" style={{ padding: '1.5rem' }}>
            {/* Top Bar: Candidate Identity + Status Pill */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.9rem',
                paddingBottom: '1.15rem',
                borderBottom: '1px solid rgba(186, 230, 253, 0.1)'
              }}
            >
              <div>
                <h2 style={{ margin: '0 0 0.25rem', fontSize: 'clamp(1.45rem, 3.2vw, 1.8rem)', fontFamily: 'var(--font-display)', color: 'var(--text-primary)', lineHeight: 1.2 }}>
                  {result.candidateName || `${result.cohortName} Application`}
                </h2>
                <div style={{ fontSize: '0.84rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                  Step {stage.step} of {TIMELINE_STEPS.length} &bull; {result.cohortName}
                </div>
              </div>

              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.42rem 0.95rem',
                  borderRadius: '9999px',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  background: palette.badgeBg,
                  border: `1px solid ${palette.badgeBorder}`,
                  color: palette.badgeText
                }}
              >
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: palette.dot }} />
                {stage.label}
              </span>
            </div>

            {/* Split Content: Timeline on Left, Details Dossier on Right */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '1.5rem 2rem',
                paddingTop: '1.25rem'
              }}
            >
              {/* Left Column: Summary + Vertical Timeline */}
              <div>
                <p style={{ margin: '0 0 1.25rem', color: 'var(--text-secondary)', fontSize: '0.96rem', lineHeight: 1.6 }}>
                  {stage.description}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {TIMELINE_STEPS.map((item, idx) => {
                    const isLast = idx === TIMELINE_STEPS.length - 1;
                    const isCompleted = stage.step > item.step || (stage.step === 5 && !isRejected);
                    const isCurrent = stage.step === item.step;
                    const isReached = stage.step >= item.step;
                    const stepColor = isCurrent
                      ? palette.dot
                      : isCompleted
                        ? '#10b981'
                        : 'rgba(148, 163, 184, 0.25)';
                    const stepTime =
                      stage.stepTimestamps?.[item.step] ||
                      (item.step === 1 ? result.submittedAt : isCurrent ? stage.updatedAt : null);
                    const displayTitle = isCurrent ? stage.label : item.title;

                    return (
                      <div key={item.step} style={{ display: 'flex', gap: '0.9rem', alignItems: 'stretch' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '24px', flexShrink: 0 }}>
                          <span
                            style={{
                              width: '24px',
                              height: '24px',
                              borderRadius: '50%',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              fontFamily: 'var(--font-mono)',
                              background: isReached ? stepColor : 'transparent',
                              color: isReached ? '#060913' : 'var(--text-muted)',
                              border: isReached ? 'none' : '1.5px solid rgba(148, 163, 184, 0.3)',
                              flexShrink: 0
                            }}
                          >
                            {isCompleted ? '✓' : item.step}
                          </span>
                          {!isLast && (
                            <div
                              style={{
                                width: '1.5px',
                                flex: 1,
                                minHeight: '18px',
                                margin: '4px 0',
                                background: stage.step > item.step ? 'rgba(16, 185, 129, 0.65)' : 'rgba(148, 163, 184, 0.18)'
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
                              fontWeight: isCurrent ? 600 : isReached ? 500 : 400,
                              color: isCurrent ? palette.badgeText : isReached ? 'var(--text-primary)' : 'var(--text-muted)',
                              lineHeight: 1.35
                            }}
                          >
                            {displayTitle}
                          </span>
                          {isReached && stepTime && (
                            <span style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                              {formatIstDateTime(stepTime, '')}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Key Details & Next Step */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div
                  style={{
                    borderRadius: '10px',
                    border: '1px solid rgba(186, 230, 253, 0.1)',
                    background: 'rgba(15, 23, 42, 0.45)',
                    padding: '1rem',
                    display: 'grid',
                    gap: '0.85rem'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
                      APPLICATION ID
                    </div>
                    <div style={{ fontSize: '0.92rem', fontFamily: 'var(--font-mono)', color: '#93c5fd', wordBreak: 'break-all' }}>
                      {result.applicationId}
                    </div>
                  </div>

                  {result.domain && (
                    <div style={{ paddingTop: '0.75rem', borderTop: '1px solid rgba(186, 230, 253, 0.08)' }}>
                      <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
                        DOMAIN
                      </div>
                      <div style={{ fontSize: '0.94rem', color: 'var(--text-primary)', lineHeight: 1.45 }}>
                        {result.domain}
                      </div>
                    </div>
                  )}

                  {typeof stage.tokenNumber === 'number' && (
                    <div style={{ paddingTop: '0.75rem', borderTop: '1px solid rgba(186, 230, 253, 0.08)' }}>
                      <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
                        INTERVIEW QUEUE
                      </div>
                      <div style={{ fontSize: '0.96rem', fontFamily: 'var(--font-mono)', color: '#6ee7b7', fontWeight: 600 }}>
                        Token #{stage.tokenNumber}
                      </div>
                    </div>
                  )}

                  {stage.interviewDetails && (stage.interviewDetails.date || stage.interviewDetails.time || stage.interviewDetails.venue) && (
                    <div style={{ paddingTop: '0.75rem', borderTop: '1px solid rgba(186, 230, 253, 0.08)' }}>
                      <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: '#6ee7b7', marginBottom: '0.35rem' }}>
                        INTERVIEW SCHEDULE
                      </div>
                      <div style={{ display: 'grid', gap: '0.25rem', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                        {stage.interviewDetails.date && <div><strong>Date:</strong> {stage.interviewDetails.date}</div>}
                        {stage.interviewDetails.time && <div><strong>Time:</strong> {stage.interviewDetails.time}</div>}
                        {stage.interviewDetails.venue && <div><strong>Venue:</strong> {stage.interviewDetails.venue}</div>}
                      </div>
                    </div>
                  )}
                </div>

                {nextHint && (
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.55, padding: '0 0.15rem' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>
                      WHAT&apos;S NEXT
                    </span>
                    {nextHint}
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: 'auto', paddingTop: '0.25rem' }}>
                  <button
                    type="button"
                    onClick={handleCopyStatusLink}
                    className="btn-outline btn-sm"
                    style={{ fontSize: '0.8rem' }}
                  >
                    {copied ? 'Link Copied' : 'Copy Status Link'}
                  </button>
                  {!showLookup && (
                    <button
                      type="button"
                      onClick={handleResetLookup}
                      className="btn-outline btn-sm"
                      style={{ fontSize: '0.8rem' }}
                    >
                      Check Another
                    </button>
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

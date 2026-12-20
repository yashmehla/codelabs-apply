import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import SpotlightCard from '../components/SpotlightCard';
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
  const [copied, setCopied] = useState(false);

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

  const stage = result?.stage;
  const palette = TONE_COLORS[stage?.tone] || TONE_COLORS.neutral;
  const isRejected = stage?.key === 'not_shortlisted' || stage?.key === 'not_selected';
  const nextHint = NEXT_STEP_HINT[stage?.key] || '';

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
            {cohortName} and newer cohorts &bull; Enter the email and mobile number used during submission
          </p>
        </div>

        {(!queryId || error) && (
          <SpotlightCard className="status-lookup-card" style={{ marginBottom: result ? '1rem' : 0 }}>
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
          </SpotlightCard>
        )}

        {loading && !result && (
          <SpotlightCard className="status-dossier-card" style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.94rem' }}>
            Fetching application status...
          </SpotlightCard>
        )}

        {result && stage && (
          <div style={{ display: 'grid', gap: '1rem' }}>
            <SpotlightCard className="status-dossier-card">
              <div className="status-dossier-head">
                <div>
                  <h2 className="status-candidate-name">
                    {result.candidateName || `${result.cohortName} Application`}
                  </h2>
                  <div className="status-submeta">
                    Step {stage.step} of {TIMELINE_STEPS.length} &bull; {result.cohortName}
                  </div>
                </div>

                <span className="status-indicator" style={{ color: palette.text }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: palette.dot }} />
                  {stage.label}
                </span>
              </div>

              <div className="status-segments" aria-hidden="true">
                {TIMELINE_STEPS.map((item) => {
                  const isReached = stage.step >= item.step;
                  const isCurrent = stage.step === item.step;
                  const color = isCurrent
                    ? palette.dot
                    : isReached
                      ? '#10b981'
                      : 'rgba(148, 163, 184, 0.16)';
                  return <div key={item.step} className="status-segment" style={{ background: color }} />;
                })}
              </div>

              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.96rem', lineHeight: 1.6 }}>
                {stage.description}
              </p>
            </SpotlightCard>

            <div className="status-bento-grid">
              <SpotlightCard className="status-dossier-card">
                <div className="status-bento-k" style={{ marginBottom: '1rem' }}>TIMELINE</div>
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
                      <div key={item.step} style={{ display: 'flex', gap: '0.85rem', alignItems: 'stretch' }}>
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
                              color: isCurrent ? palette.text : isReached ? 'var(--text-primary)' : 'var(--text-muted)',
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
              </SpotlightCard>

              <SpotlightCard className="status-dossier-card">
                <div className="status-bento-box">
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

                {nextHint && (
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.55, marginTop: '0.9rem' }}>
                    <div className="status-bento-k">WHAT&apos;S NEXT</div>
                    {nextHint}
                  </div>
                )}

                <div style={{ marginTop: '0.9rem' }}>
                  <button
                    type="button"
                    onClick={handleCopyStatusLink}
                    className="btn-outline btn-sm"
                    style={{ fontSize: '0.8rem' }}
                  >
                    {copied ? 'Link Copied' : 'Copy Status Link'}
                  </button>
                </div>
              </SpotlightCard>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

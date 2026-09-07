import React from 'react';
import { useLocation } from 'react-router-dom';
import { getMainSiteUrl } from '../utils/navigation';

export default function SuccessConfirmation() {
  const mainSiteUrl = getMainSiteUrl();
  const location = useLocation();
  const state = location.state || {
    referenceId: 'CL-2026-CONFIRMED',
    fullName: 'Candidate',
    primaryDomain: 'CodeLABS Track',
    submittedAt: new Date()
  };

  const formattedDate = new Date(state.submittedAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <main className="section" style={{ minHeight: '85vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem 1rem' }}>
      <div className="container" style={{ maxWidth: '680px' }}>
        <div 
          className="claude-card" 
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-light)',
            borderRadius: '16px',
            padding: '2.5rem',
            boxShadow: 'var(--shadow-card)',
            position: 'relative'
          }}
        >
          {/* Top Badge */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '1rem' }}>
            <div className="dark-pill" style={{ margin: 0 }}>
              <span className="pill-dot"></span>
              <span>Application Confirmed</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Fall 2026 Intake</span>
          </div>

          <h1 className="font-serif" style={{ fontSize: '2.2rem', color: 'var(--text-primary)', lineHeight: 1.2, marginBottom: '0.85rem' }}>
            Application Received <span className="serif-italic" style={{ color: 'var(--accent-red-bright)' }}>Successfully</span>
          </h1>
          
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.65, marginBottom: '2rem' }}>
            Thank you, <strong>{state.fullName}</strong>. Your candidate credentials and Statement of Purpose have been securely encrypted and recorded in the CodeLABS intake database.
          </p>

          {/* Reference Receipt Box */}
          <div style={{ background: '#121211', border: '1px solid var(--border-light)', borderRadius: '10px', padding: '1.5rem', marginBottom: '2rem' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem' }}>
              Official Application Reference ID
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--accent-red-bright)', letterSpacing: '0.04em', fontFamily: 'var(--font-mono)' }}>
              {state.referenceId}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
              Track: {state.primaryDomain} &bull; Timestamp: {formattedDate}
            </div>
          </div>

          {/* Next Steps Roadmap */}
          <div style={{ marginBottom: '2.5rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem' }}>
              What Happens Next:
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                <span style={{ color: 'var(--accent-red-bright)', fontWeight: 700 }}>01.</span>
                <span><strong>Screening &amp; Review:</strong> Domain leads review submissions and shortlisted candidates will be notified by September 10, 2026.</span>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                <span style={{ color: 'var(--accent-red-bright)', fontWeight: 700 }}>02.</span>
                <span><strong>Interactive Review:</strong> Shortlisted applicants join a problem-solving discussion with club mentors.</span>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                <span style={{ color: 'var(--accent-red-bright)', fontWeight: 700 }}>03.</span>
                <span><strong>Cohort Induction:</strong> Official track allocation and inaugural 24h HackSprint commencement on September 15.</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center' }}>
            <button onClick={handlePrint} className="btn-outline btn-sm">
              Print / Save Receipt
            </button>
            <a href={mainSiteUrl} className="btn-white btn-sm">
              Back to Main Website &rarr;
            </a>
          </div>

        </div>
      </div>
    </main>
  );
}

import React from 'react';
import { useLocation, Link } from 'react-router-dom';

export default function SuccessConfirmation() {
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
    <main className="section" style={{ minHeight: '85vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="container" style={{ maxWidth: '680px' }}>
        <div style={{
          background: 'rgba(10, 14, 22, 0.96)',
          border: '2px solid var(--accent-red)',
          padding: '3rem 2.25rem',
          boxShadow: 'var(--shadow-black-lg)',
          position: 'relative'
        }}>
          
          {/* Top Badge */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-dim)', paddingBottom: '1rem' }}>
            <span className="hero-tag red">APPLICATION CONFIRMED</span>
            <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--accent-yellow)', fontWeight: 800 }}>FALL 2026 INTAKE</span>
          </div>

          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.1rem', fontWeight: 900, color: '#fff', lineHeight: 1.15, marginBottom: '0.75rem' }}>
            Application Received Successfully!
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '2rem' }}>
            Thank you, <strong>{state.fullName}</strong>. Your candidate credentials and Statement of Purpose have been securely encrypted and stored in the CodeLABS intake database.
          </p>

          {/* Reference Receipt Box */}
          <div style={{ background: '#000', border: '1px solid var(--border-bold)', padding: '1.5rem', marginBottom: '2rem' }}>
            <div className="mono text-muted" style={{ fontSize: '0.7rem', fontWeight: 800, marginBottom: '0.35rem' }}>
              OFFICIAL APPLICATION REFERENCE ID:
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.8rem', fontWeight: 900, color: 'var(--accent-red-bright)', letterSpacing: '0.05em' }}>
              {state.referenceId}
            </div>
            <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
              Track: {state.primaryDomain} &bull; Timestamp: {formattedDate}
            </div>
          </div>

          {/* Next Steps Roadmap */}
          <div style={{ marginBottom: '2.5rem' }}>
            <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.75rem' }}>
              WHAT HAPPENS NEXT:
            </div>

            <ul className="spec-list" style={{ listStyle: 'none' }}>
              <li className="spec-item">
                <span className="spec-item-num">01.</span>
                <span><strong>Screening &amp; Review:</strong> Domain leads review submissions and shortlisted candidates will be notified by September 10, 2026.</span>
              </li>
              <li className="spec-item">
                <span className="spec-item-num">02.</span>
                <span><strong>Interactive Review:</strong> Shortlisted applicants join a problem-solving discussion with club mentors.</span>
              </li>
              <li className="spec-item">
                <span className="spec-item-num">03.</span>
                <span><strong>Cohort Induction:</strong> Official track allocation and inaugural 24h HackSprint commencement on September 15.</span>
              </li>
            </ul>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center' }}>
            <button onClick={handlePrint} className="btn-brutal btn-dark btn-sm">
              Print / Save Receipt
            </button>
            <a href="https://codelabs.mxhl.in" className="btn-brutal btn-sm">
              Back to Main Website &rarr;
            </a>
          </div>

        </div>
      </div>
    </main>
  );
}

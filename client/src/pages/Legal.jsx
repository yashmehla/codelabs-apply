import React from 'react';
import { Link, useParams } from 'react-router-dom';

const TABS = [
  { id: 'overview', to: '/legal', label: 'Overview' },
  { id: 'privacy', to: '/legal/privacy', label: 'Privacy Policy' },
  { id: 'terms', to: '/legal/terms', label: 'Terms & Conditions' }
];

const linkStyle = {
  color: 'var(--text-primary)',
  textDecoration: 'underline',
  textUnderlineOffset: '3px'
};

const sectionHeadingStyle = {
  fontSize: '1.08rem',
  fontWeight: 600,
  color: 'var(--text-primary)',
  margin: '0 0 0.55rem',
  letterSpacing: '-0.01em'
};

const paragraphStyle = {
  margin: 0,
  color: 'var(--text-secondary)',
  fontSize: '0.94rem',
  lineHeight: 1.72
};

export default function Legal() {
  const { section } = useParams();
  const active = section === 'privacy' || section === 'terms' ? section : 'overview';

  return (
    <main style={{ paddingTop: '2.75rem', paddingBottom: '5rem' }}>
      <div className="container" style={{ maxWidth: active === 'overview' ? '920px' : '780px' }}>
        <nav aria-label="Breadcrumb" style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
          <Link to="/" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>CodeLABS Apply</Link>
          <span style={{ margin: '0 0.45rem' }}>/</span>
          {active === 'overview' ? (
            <span style={{ color: 'var(--text-secondary)' }}>Legal</span>
          ) : (
            <>
              <Link to="/legal" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Legal</Link>
              <span style={{ margin: '0 0.45rem' }}>/</span>
              <span style={{ color: 'var(--text-secondary)' }}>
                {active === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
              </span>
            </>
          )}
        </nav>

        <header style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.12)', paddingBottom: '1.35rem', marginBottom: '1.5rem' }}>
          <h1
            style={{
              fontFamily: 'var(--font-sans, system-ui, -apple-system, sans-serif)',
              fontWeight: 600,
              fontSize: 'clamp(1.75rem, 3.2vw, 2.25rem)',
              letterSpacing: '-0.02em',
              color: 'var(--text-primary)',
              margin: '0 0 0.65rem',
              lineHeight: 1.2
            }}
          >
            {active === 'overview' && 'Candidate Intake Legal — apply.thecodelabs.org'}
            {active === 'privacy' && 'Candidate Intake Privacy Policy'}
            {active === 'terms' && 'Candidate Intake Terms & Conditions'}
          </h1>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1.25rem', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            <span>Effective Date: December 23, 2026</span>
            <span>Scope: apply.thecodelabs.org</span>
            <span>Authority: CSE Department, JMIT Radaur</span>
          </div>
        </header>

        <div
          role="navigation"
          aria-label="Legal Documents"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1.5rem',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            marginBottom: '2rem'
          }}
        >
          {TABS.map((tab) => {
            const isActive = active === tab.id;
            return (
              <Link
                key={tab.id}
                to={tab.to}
                style={{
                  padding: '0.5rem 0 0.7rem',
                  fontSize: '0.9rem',
                  fontWeight: isActive ? 600 : 400,
                  color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                  textDecoration: 'none',
                  borderBottom: isActive ? '2px solid var(--text-primary)' : '2px solid transparent',
                  marginBottom: '-1px'
                }}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        {active === 'overview' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '1.5rem'
            }}
          >
            <section
              style={{
                border: '1px solid rgba(255, 255, 255, 0.12)',
                borderRadius: '6px',
                background: 'rgba(255, 255, 255, 0.015)',
                padding: '1.75rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1.25rem'
              }}
            >
              <div>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 0.65rem' }}>
                  Candidate Intake Privacy Policy
                </h2>
                <p style={{ ...paragraphStyle, marginBottom: '1rem' }}>
                  Governs how applicant data submitted on <code>apply.thecodelabs.org</code> is collected, evaluated, tracked on <code>/status</code>, and stored for cohort recruitment.
                </p>
                <ul style={{ margin: 0, paddingLeft: '1.15rem', color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.7 }}>
                  <li>Applicant personal and academic data collected</li>
                  <li>Interview evaluation, QR passes, and queue tokens</li>
                  <li>Status lookup and reviewer confidentiality</li>
                  <li>Tally, MongoDB, and Resend data processors</li>
                </ul>
              </div>
              <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '1rem' }}>
                <Link to="/legal/privacy" style={{ ...linkStyle, fontSize: '0.9rem', fontWeight: 500 }}>
                  Read Privacy Policy →
                </Link>
              </div>
            </section>

            <section
              style={{
                border: '1px solid rgba(255, 255, 255, 0.12)',
                borderRadius: '6px',
                background: 'rgba(255, 255, 255, 0.015)',
                padding: '1.75rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1.25rem'
              }}
            >
              <div>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 0.65rem' }}>
                  Candidate Intake Terms &amp; Conditions
                </h2>
                <p style={{ ...paragraphStyle, marginBottom: '1rem' }}>
                  Establishes eligibility, applicant conduct, QR check-in pass rules, recruitment disclaimers, and CodeLABS AI enquiry handling for cohort intake under the CSE Department, JMIT.
                </p>
                <ul style={{ margin: 0, paddingLeft: '1.15rem', color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.7 }}>
                  <li>Authorized recruitment under CSE Department, JMIT</li>
                  <li>Truthful submissions and QR pass restrictions</li>
                  <li>Selection, slot, and queue token disclaimers</li>
                  <li>Enquiries via codelabs@jmit.ac.in &amp; CodeLABS AI</li>
                </ul>
              </div>
              <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '1rem' }}>
                <Link to="/legal/terms" style={{ ...linkStyle, fontSize: '0.9rem', fontWeight: 500 }}>
                  Read Terms &amp; Conditions →
                </Link>
              </div>
            </section>
          </div>
        )}

        {active === 'privacy' && (
          <article style={{ display: 'grid', gap: '1.75rem' }}>
            <section>
              <h2 style={sectionHeadingStyle}>1. Scope &amp; Institutional Authority</h2>
              <p style={paragraphStyle}>
                This Privacy Policy applies exclusively to the CodeLABS Candidate Intake &amp; Recruitment Portal (<code>apply.thecodelabs.org</code>), operated by CodeLABS — an authorized technical club under the Department of Computer Science &amp; Engineering (CSE Department) at Seth Jai Parkash Mukand Lal Institute of Engineering and Technology (JMIT), Radaur. General club website terms and policies are published separately at{' '}
                <a href="https://thecodelabs.org/legal" target="_blank" rel="noopener noreferrer" style={linkStyle}>
                  thecodelabs.org/legal
                </a>.
              </p>
            </section>

            <section style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '1.5rem' }}>
              <h2 style={sectionHeadingStyle}>2. Candidate Information Collected</h2>
              <p style={paragraphStyle}>
                When you submit an application through <code>apply.thecodelabs.org</code>, we collect the information entered in the intake form, including Full Name, Institute Email Address, Mobile Number, University/College Roll Number, Class/Section, Academic Year, Department, Domain Preference, Experience Level, optional developer profile links (GitHub, LinkedIn, LeetCode, Codeforces), and written application responses.
              </p>
            </section>

            <section style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '1.5rem' }}>
              <h2 style={sectionHeadingStyle}>3. Purpose and Recruitment Processing</h2>
              <p style={paragraphStyle}>
                Submitted candidate data is used strictly for application screening, shortlisting, technical interview coordination, generating QR check-in passes and attendance queue tokens, sending official cohort status emails, and powering live status lookup on <code>/status</code>.
              </p>
            </section>

            <section style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '1.5rem' }}>
              <h2 style={sectionHeadingStyle}>4. Status Lookup &amp; Confidentiality</h2>
              <p style={paragraphStyle}>
                Applicants can check their current stage on <code>apply.thecodelabs.org/status</code> using their registered Email Address and Mobile Number or via their direct Application ID link. Internal reviewer notes, interview scores, and hiring committee deliberations are confidential and never displayed publicly. Selection or rejection outcomes are reflected on <code>/status</code> only after the official decision email has been dispatched.
              </p>
            </section>

            <section style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '1.5rem' }}>
              <h2 style={sectionHeadingStyle}>5. Third-Party Processors, Analytics, Retention &amp; Deletion</h2>
              <p style={paragraphStyle}>
                Form responses are collected via Tally, application and interview attendance records are stored in MongoDB, and transactional recruitment emails are delivered via Resend. We also use <strong>Google Tag Manager / Google Analytics</strong> for aggregated portal traffic and performance analytics, which may use cookies or pseudonymous browser identifiers. CodeLABS never sells or discloses applicant data to advertisers. You may request correction or deletion of your application record by emailing{' '}
                <a href="mailto:codelabs@jmit.ac.in" style={linkStyle}>codelabs@jmit.ac.in</a>{' '}
                from your registered email address with your Application ID.
              </p>
            </section>
          </article>
        )}

        {active === 'terms' && (
          <article style={{ display: 'grid', gap: '1.75rem' }}>
            <section>
              <h2 style={sectionHeadingStyle}>1. Institutional Authorization &amp; Scope</h2>
              <p style={paragraphStyle}>
                CodeLABS is an authorized technical and computing club at Seth Jai Parkash Mukand Lal Institute of Engineering and Technology (JMIT), Radaur, Haryana, operating under the <strong>Department of Computer Science &amp; Engineering (CSE Department), JMIT Radaur</strong>. All recruitment drives, interviews, and cohort selections conducted through <code>apply.thecodelabs.org</code> and <code>/status</code> are governed by these Terms &amp; Conditions. General website policies are maintained separately at{' '}
                <a href="https://thecodelabs.org/legal" target="_blank" rel="noopener noreferrer" style={linkStyle}>
                  thecodelabs.org/legal
                </a>.
              </p>
            </section>

            <section style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '1.5rem' }}>
              <h2 style={sectionHeadingStyle}>2. Eligibility &amp; Truthful Submissions</h2>
              <p style={paragraphStyle}>
                Applications are open to eligible students of JMIT Radaur as specified in the active cohort notice. You agree to submit accurate personal, academic, and contact information, submit only genuine developer profiles and responses, and refrain from submitting duplicate, falsified, or impersonated applications.
              </p>
            </section>

            <section style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '1.5rem' }}>
              <h2 style={sectionHeadingStyle}>3. QR Check-In Passes &amp; Portal Integrity</h2>
              <p style={paragraphStyle}>
                Interview QR check-in passes and queue tokens issued to shortlisted candidates are strictly personal and non-transferable. You agree not to share, duplicate, alter, or forge QR passes, and not to scrape, enumerate, or attempt unauthorized access to restricted administrative systems or portal APIs.
              </p>
            </section>

            <section style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '1.5rem' }}>
              <h2 style={sectionHeadingStyle}>4. Recruitment &amp; Availability Disclaimers</h2>
              <p style={paragraphStyle}>
                Submitting an application or attending an interview does not guarantee shortlisting, domain placement, or club membership; final cohort decisions rest solely with the CodeLABS Hiring Team, Council, and CSE Department oversight. Interview timings, venue assignments, queue token counts, and <code>/status</code> updates are provided on an &ldquo;as-is&rdquo; and &ldquo;as-available&rdquo; basis and may be adjusted by coordinators when required.
              </p>
            </section>

            <section style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '1.5rem' }}>
              <h2 style={sectionHeadingStyle}>5. General Enquiries and CodeLABS AI Notice</h2>
              <p style={paragraphStyle}>
                General enquiries sent by emailing{' '}
                <a href="mailto:codelabs@jmit.ac.in" style={linkStyle}>codelabs@jmit.ac.in</a>{' '}
                may be handled, triaged, or responded to by <strong>CodeLABS AI</strong> alongside or prior to review by a human coordinator. Do not send passwords or sensitive personal documents in general enquiry emails. For application corrections, interview scheduling issues, or data deletion requests, include your Application ID clearly so it can be routed to a recruitment administrator.
              </p>
            </section>
          </article>
        )}
      </div>
    </main>
  );
}

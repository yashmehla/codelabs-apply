import React from 'react';
import { Link, useParams } from 'react-router-dom';

function SectionNav({ current }) {
  const items = [
    { id: 'overview', to: '/legal', label: 'All Legal' },
    { id: 'privacy', to: '/legal/privacy', label: 'Privacy Policy' },
    { id: 'terms', to: '/legal/terms', label: 'Terms & Conditions' },
    { id: 'disclaimers', to: '/legal/disclaimers', label: 'Disclaimers' }
  ];

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.5rem' }}>
      {items.map((item) => (
        <Link
          key={item.id}
          to={item.to}
          className={current === item.id ? 'btn-white btn-sm' : 'btn-outline btn-sm'}
          style={{ textDecoration: 'none' }}
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}

export default function Legal() {
  const { section } = useParams();
  const active = section === 'privacy' || section === 'terms' || section === 'disclaimers' ? section : 'overview';

  return (
    <main className="section apply-section">
      <div className="container" style={{ maxWidth: '940px' }}>
        <div className="apply-hero" style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-ice)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
            GOVERNANCE &amp; COMPLIANCE
          </div>
          <h1
            className="hero-title"
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              letterSpacing: '-0.03em',
              fontSize: 'clamp(2rem, 5vw, 3rem)',
              marginBottom: '0.6rem',
              lineHeight: 1.1
            }}
          >
            {active === 'overview' && (
              <>
                Legal &amp; <span style={{ color: 'var(--accent-red-bright)' }}>Policies</span>
              </>
            )}
            {active === 'privacy' && (
              <>
                Privacy <span style={{ color: 'var(--accent-red-bright)' }}>Policy</span>
              </>
            )}
            {active === 'terms' && (
              <>
                Terms &amp; <span style={{ color: 'var(--accent-red-bright)' }}>Conditions</span>
              </>
            )}
            {active === 'disclaimers' && (
              <>
                Disclaimers &amp; <span style={{ color: 'var(--accent-red-bright)' }}>AI Notice</span>
              </>
            )}
          </h1>
          <p className="apply-subtitle" style={{ margin: 0, maxWidth: '680px' }}>
            Applies to <strong>apply.thecodelabs.org</strong>, <strong>thecodelabs.org</strong>, and CodeLABS JMIT recruitment portals. Last updated December 2026.
          </p>
        </div>

        <SectionNav current={active} />

        {active === 'overview' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '1.2rem'
            }}
          >
            <section className="claude-card" style={{ padding: '1.55rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-ice)', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: '0.45rem' }}>
                  01 / DATA &amp; INTAKE
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', fontWeight: 600, margin: '0 0 0.7rem', color: 'var(--text-primary)' }}>
                  Privacy Policy
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem', lineHeight: 1.65, margin: 0 }}>
                  Details what application data is collected on <code>apply.thecodelabs.org</code>, how <code>/status</code> lookup works, and how records are stored via Tally, MongoDB, and Resend without third-party data sales.
                </p>
              </div>
              <div>
                <Link to="/legal/privacy" className="btn-outline btn-sm" style={{ textDecoration: 'none' }}>
                  Read Privacy Policy →
                </Link>
              </div>
            </section>

            <section className="claude-card" style={{ padding: '1.55rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-ice)', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: '0.45rem' }}>
                  02 / USAGE &amp; CONDUCT
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', fontWeight: 600, margin: '0 0 0.7rem', color: 'var(--text-primary)' }}>
                  Terms &amp; Conditions
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem', lineHeight: 1.65, margin: 0 }}>
                  Covers acceptable use of the intake portal, QR interview passes, branding and open-source licensing, and official certificate verification on <code>thecodelabs.org/verify</code>.
                </p>
              </div>
              <div>
                <Link to="/legal/terms" className="btn-outline btn-sm" style={{ textDecoration: 'none' }}>
                  Read Terms &amp; Conditions →
                </Link>
              </div>
            </section>

            <section className="claude-card" style={{ padding: '1.55rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-ice)', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: '0.45rem' }}>
                  03 / DISCLOSURES
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', fontWeight: 600, margin: '0 0 0.7rem', color: 'var(--text-primary)' }}>
                  Disclaimers
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem', lineHeight: 1.65, margin: 0 }}>
                  Explains that submitting an application does not guarantee cohort selection, interview slots and queue tokens may be adjusted, and portal tools are provided on a best-effort basis.
                </p>
              </div>
              <div>
                <Link to="/legal/disclaimers" className="btn-outline btn-sm" style={{ textDecoration: 'none' }}>
                  Read Disclaimers →
                </Link>
              </div>
            </section>

            <section className="claude-card" style={{ padding: '1.55rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-ice)', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: '0.45rem' }}>
                  04 / EMAIL &amp; AI NOTICE
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', fontWeight: 600, margin: '0 0 0.7rem', color: 'var(--text-primary)' }}>
                  Enquiries &amp; CodeLABS AI
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem', lineHeight: 1.65, margin: 0 }}>
                  General enquiries sent by emailing{' '}
                  <a href="mailto:codelabs@jmit.ac.in" style={{ color: 'var(--accent-red-bright)', textDecoration: 'underline' }}>
                    codelabs@jmit.ac.in
                  </a>{' '}
                  may be handled, triaged, or responded to by <strong>CodeLABS AI</strong> alongside or prior to human review.
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                <Link to="/legal/disclaimers" className="btn-outline btn-sm" style={{ textDecoration: 'none' }}>
                  Full AI Notice →
                </Link>
                <a href="mailto:codelabs@jmit.ac.in" className="btn-outline btn-sm" style={{ textDecoration: 'none' }}>
                  Email CodeLABS
                </a>
              </div>
            </section>
          </div>
        )}

        {active === 'privacy' && (
          <section className="claude-card" style={{ padding: '1.65rem' }}>
            <div style={{ display: 'grid', gap: '0.95rem', color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.7 }}>
              <p style={{ margin: 0 }}>
                <strong>1. Information Collected During Applications:</strong> When you apply through <code>apply.thecodelabs.org</code>, we collect the details you provide in the form, including Full Name, Institute Email ID, Phone Number, Roll Number, Class/Section, Year, Department, Domain Preference, Experience Level, optional developer profile links (GitHub, LinkedIn, LeetCode, Codeforces), and written responses.
              </p>
              <p style={{ margin: 0 }}>
                <strong>2. How Application Data Is Used:</strong> Your submission is used strictly to evaluate your application, coordinate interviews, generate QR check-in passes and attendance queue tokens, send recruitment updates via email, and display your live progress on <code>/status</code>.
              </p>
              <p style={{ margin: 0 }}>
                <strong>3. Status Lookup &amp; Confidentiality:</strong> On <code>/status</code>, you can check your application stage using your submission Email + Mobile Number or your direct Application ID link. Internal reviewer notes and staff evaluations are never displayed publicly. Decisions are shown once the official decision email has been sent.
              </p>
              <p style={{ margin: 0 }}>
                <strong>4. Storage, Third-Party Processors &amp; Retention:</strong> Forms are collected via Tally, review and attendance records are stored in MongoDB, and transactional emails are delivered via Resend. We never sell candidate data. You may request correction or deletion of your application data by emailing{' '}
                <a href="mailto:codelabs@jmit.ac.in" style={{ color: 'var(--accent-red-bright)', textDecoration: 'underline' }}>
                  codelabs@jmit.ac.in
                </a>.
              </p>
            </div>
          </section>
        )}

        {active === 'terms' && (
          <section className="claude-card" style={{ padding: '1.65rem' }}>
            <div style={{ display: 'grid', gap: '0.95rem', color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.7 }}>
              <p style={{ margin: 0 }}>
                <strong>1. Scope:</strong> These terms govern your use of the official CodeLABS websites, candidate intake portal (<code>apply.thecodelabs.org</code>), status tracker (<code>/status</code>), and credential verification portal (<code>thecodelabs.org/verify</code>) at Seth Jai Parkash Mukand Lal Institute of Engineering and Technology (JMIT), Radaur.
              </p>
              <p style={{ margin: 0 }}>
                <strong>2. Acceptable Use:</strong> You agree to submit accurate personal and academic details, not impersonate another applicant, not share or forge interview QR passes, and not attempt unauthorized access or automated scraping against portal APIs.
              </p>
              <p style={{ margin: 0 }}>
                <strong>3. Branding &amp; Intellectual Property:</strong> The CodeLABS name, wordmark, logos, official certificates, and portal designs belong to CodeLABS JMIT. Open-source repositories remain governed by their respective licenses (MIT / AGPL-3.0), which do not grant trademark or branding rights.
              </p>
              <p style={{ margin: 0 }}>
                <strong>4. Selection &amp; Verification:</strong> Official certificates are valid only when verifiable on <code>thecodelabs.org/verify</code>. CodeLABS reserves the right to revoke passes or certificates issued in error or obtained through misconduct.
              </p>
            </div>
          </section>
        )}

        {active === 'disclaimers' && (
          <section className="claude-card" style={{ padding: '1.65rem' }}>
            <div style={{ display: 'grid', gap: '0.95rem', color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.7 }}>
              <p style={{ margin: 0 }}>
                <strong>1. General Enquiries &amp; CodeLABS AI Notice:</strong> General enquiries sent by emailing{' '}
                <a href="mailto:codelabs@jmit.ac.in" style={{ color: 'var(--accent-red-bright)', textDecoration: 'underline' }}>
                  codelabs@jmit.ac.in
                </a>{' '}
                may be handled, triaged, or responded to by <strong>CodeLABS AI</strong> alongside or prior to review by a human club coordinator. Please avoid including passwords or unnecessary sensitive documents in enquiry emails.
              </p>
              <p style={{ margin: 0 }}>
                <strong>2. No Guarantee of Selection:</strong> Submitting an application or attending an interview does not guarantee shortlisting, domain placement, or club membership. Final cohort decisions rest with the CodeLABS Hiring Team and Council.
              </p>
              <p style={{ margin: 0 }}>
                <strong>3. Portal &amp; Schedule Availability:</strong> Interview schedules, queue token estimates, and status updates are provided on a best-effort basis and may be adjusted by coordinators when required. Always rely on official emails and <code>/status</code> for your latest schedule.
              </p>
              <p style={{ margin: 0 }}>
                <strong>4. Escalation to Human Review:</strong> For application corrections, interview scheduling issues, or data removal requests, include your Application ID in your email so our team can review it directly.
              </p>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

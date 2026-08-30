import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { submitApplication } from '../services/api';

export default function ApplyForm() {
  const navigate = useNavigate();
  const [formStartTime] = useState(Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [formData, setFormData] = useState({
    fullName: '',
    collegeEmail: '',
    collegeRollNo: '',
    phone: '',
    department: 'Computer Science & Engineering',
    yearOfStudy: '1st Year (Batch of 2030)',
    primaryDomain: 'AI & Machine Learning (Track 01)',
    experienceLevel: 'Beginner (Passionate to learn)',
    githubProfile: '',
    leetcodeOrCodeforces: '',
    statementOfPurpose: '',
    website_hp_check: '' // Invisible Honeypot field
  });

  const domains = [
    {
      id: 'AI & Machine Learning (Track 01)',
      title: 'Domain 01: AI & Machine Learning',
      subtitle: 'Track: Intelligence & Data',
      desc: 'Machine learning algorithms, PyTorch, computer vision with OpenCV, Hugging Face NLP transformers, and data science.',
      pills: ['Python', 'PyTorch', 'TensorFlow', 'OpenCV', 'Pandas']
    },
    {
      id: 'Development in MERN & Java (Track 02)',
      title: 'Domain 02: Development (MERN & Java)',
      subtitle: 'Track: Fullstack & Enterprise',
      desc: 'Fullstack web development in React, Next.js, Node.js, Express, and enterprise Java Spring Boot 3 microservices & SQL.',
      pills: ['React', 'Node.js', 'Java', 'Spring Boot 3', 'MongoDB']
    },
    {
      id: 'Technical DSA in C++ & Java (Track 03)',
      title: 'Domain 03: Technical DSA & CP',
      subtitle: 'Track: Algorithms & Problem Solving',
      desc: 'Data Structures & Algorithms, Dynamic Programming, Graph Theory, and weekly competitive contests on LeetCode & Codeforces.',
      pills: ['C++20 STL', 'Java Collections', 'LeetCode', 'Codeforces', 'DP']
    }
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    // Validation
    if (!formData.fullName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!formData.collegeEmail.trim() || !formData.collegeEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!formData.collegeRollNo.trim()) {
      setErrorMessage('Please enter your college roll number.');
      return;
    }
    if (!formData.statementOfPurpose.trim() || formData.statementOfPurpose.trim().length < 30) {
      setErrorMessage('Please write at least 30 characters in your Statement of Purpose.');
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        ...formData,
        form_start_time: formStartTime
      };

      const res = await submitApplication(payload);
      if (res && res.success) {
        navigate('/success', {
          state: {
            referenceId: res.referenceId,
            fullName: res.fullName,
            primaryDomain: res.primaryDomain,
            submittedAt: res.submittedAt
          }
        });
      }
    } catch (err) {
      console.error('Submission error:', err);
      const msg = err?.response?.data?.message || err.message || 'Error submitting application. Please try again.';
      setErrorMessage(msg);
      window.scrollTo({ top: 120, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="section" style={{ minHeight: '85vh', paddingBottom: '4rem' }}>
      <div className="container" style={{ maxWidth: '880px' }}>
        
        {/* Header Intro */}
        <div className="section-head" style={{ marginBottom: '2.5rem' }}>
          <div className="section-eyebrow" style={{ color: 'var(--accent-red-bright)' }}>
            FALL 2026 COHORT INTAKE &bull; JMIT RADAUR
          </div>
          <h1 className="section-title" style={{ fontSize: 'clamp(1.8rem, 4vw, 2.75rem)' }}>
            Candidate Application Portal
          </h1>
          <p className="section-lead">
            Welcome to the official intake gateway for <strong>CodeLABS</strong> at <strong>Seth Jai Parkash Mukand Lal Institute of Engineering and Technology (JMIT)</strong>. Select your primary domain track and submit your candidate credentials below.
          </p>
        </div>

        {/* Error Alert Box */}
        {errorMessage && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.15)',
            border: '2px solid var(--accent-red)',
            padding: '1.25rem 1.5rem',
            marginBottom: '2rem',
            boxShadow: 'var(--shadow-black)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <div style={{ color: 'var(--accent-red-bright)', fontSize: '1.5rem', fontWeight: 900 }}>&times;</div>
            <div style={{ color: '#fff', fontSize: '0.9rem', fontWeight: 700 }}>{errorMessage}</div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          
          {/* Honeypot Field (Invisible to human eyes, filled by spam bots) */}
          <div style={{ display: 'none', position: 'absolute', left: '-9999px' }} aria-hidden="true">
            <input 
              type="text" 
              name="website_hp_check" 
              value={formData.website_hp_check} 
              onChange={handleChange} 
              tabIndex="-1" 
              autoComplete="off" 
            />
          </div>

          {/* Section 1: Academic & Personal Credentials */}
          <div className="form-card-block">
            <div className="form-card-header">
              <span className="domain-badge-id">STEP 01</span>
              <h2 className="form-card-title">Academic &amp; Student Credentials</h2>
            </div>

            <div className="form-grid-2">
              <div>
                <label className="form-label">
                  FULL LEGAL NAME <span className="required-star">*</span>
                </label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="e.g. Aarav Sharma"
                  className="form-input"
                  required
                />
              </div>

              <div>
                <label className="form-label">
                  COLLEGE ROLL NUMBER <span className="required-star">*</span>
                </label>
                <input
                  type="text"
                  name="collegeRollNo"
                  value={formData.collegeRollNo}
                  onChange={handleChange}
                  placeholder="e.g. 1221004"
                  className="form-input"
                  style={{ textTransform: 'uppercase' }}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label className="form-label">
                  EMAIL ADDRESS <span className="required-star">*</span>
                </label>
                <input
                  type="email"
                  name="collegeEmail"
                  value={formData.collegeEmail}
                  onChange={handleChange}
                  placeholder="e.g. student@jmit.ac.in or personal gmail"
                  className="form-input"
                  required
                />
              </div>

              <div>
                <label className="form-label">PHONE NUMBER (WHATSAPP)</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="e.g. +91 98765 43210"
                  className="form-input"
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div>
                <label className="form-label">
                  ENGINEERING DEPARTMENT <span className="required-star">*</span>
                </label>
                <select
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  className="form-input form-select"
                  required
                >
                  <option value="Computer Science & Engineering">Computer Science &amp; Engineering (CSE)</option>
                  <option value="Information Technology">Information Technology (IT)</option>
                  <option value="AI & Data Science">AI &amp; Data Science (AI&amp;DS)</option>
                  <option value="Electronics & Comm.">Electronics &amp; Comm. (ECE)</option>
                  <option value="Other Engineering">Other Engineering Branch</option>
                </select>
              </div>

              <div>
                <label className="form-label">
                  YEAR OF STUDY <span className="required-star">*</span>
                </label>
                <select
                  name="yearOfStudy"
                  value={formData.yearOfStudy}
                  onChange={handleChange}
                  className="form-input form-select"
                  required
                >
                  <option value="1st Year (Batch of 2030)">1st Year (Batch of 2030)</option>
                  <option value="2nd Year (Batch of 2029)">2nd Year (Batch of 2029)</option>
                  <option value="3rd Year (Batch of 2028)">3rd Year (Batch of 2028)</option>
                  <option value="4th Year (Batch of 2027)">4th Year (Batch of 2027)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Choose Primary Domain Track */}
          <div className="form-card-block">
            <div className="form-card-header">
              <span className="domain-badge-id">STEP 02</span>
              <h2 className="form-card-title">Select Primary Focus Domain Track <span className="required-star">*</span></h2>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              Choose the primary technical domain you want to pursue for your weekly cohort training, builds, and hackathons.
            </p>

            <div className="domain-radio-stack">
              {domains.map((dom) => {
                const isSelected = formData.primaryDomain === dom.id;
                return (
                  <div
                    key={dom.id}
                    onClick={() => setFormData(prev => ({ ...prev, primaryDomain: dom.id }))}
                    className={`domain-selectable-card ${isSelected ? 'selected' : ''}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
                      <div className={`radio-dot ${isSelected ? 'active' : ''}`}></div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 800, color: '#fff' }}>
                        {dom.title}
                      </div>
                    </div>

                    <div className="mono text-accent" style={{ fontSize: '0.72rem', fontWeight: 800, marginBottom: '0.45rem' }}>
                      {dom.subtitle}
                    </div>

                    <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '0.85rem' }}>
                      {dom.desc}
                    </p>

                    <div className="matrix-pills">
                      {dom.pills.map(p => (
                        <span key={p} className="matrix-pill">{p}</span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: '1.5rem' }}>
              <label className="form-label">
                CURRENT EXPERIENCE LEVEL IN CHOSEN DOMAIN <span className="required-star">*</span>
              </label>
              <select
                name="experienceLevel"
                value={formData.experienceLevel}
                onChange={handleChange}
                className="form-input form-select"
                required
              >
                <option value="Beginner (Passionate to learn)">Beginner (Passionate to learn &amp; build foundations)</option>
                <option value="Intermediate (Built projects / solved problems)">Intermediate (Built personal projects / solved LeetCode problems)</option>
                <option value="Advanced (Hackathons / Competitive coder)">Advanced (Hackathon winner / active competitive programmer)</option>
              </select>
            </div>
          </div>

          {/* Section 3: Technical Profiles & Links */}
          <div className="form-card-block">
            <div className="form-card-header">
              <span className="domain-badge-id">STEP 03</span>
              <h2 className="form-card-title">Technical Handles &amp; Profiles (Optional)</h2>
            </div>

            <div className="form-grid-2">
              <div>
                <label className="form-label">GITHUB PROFILE LINK</label>
                <input
                  type="url"
                  name="githubProfile"
                  value={formData.githubProfile}
                  onChange={handleChange}
                  placeholder="https://github.com/your-handle"
                  className="form-input"
                />
              </div>

              <div>
                <label className="form-label">LEETCODE / CODEFORCES / PORTFOLIO</label>
                <input
                  type="text"
                  name="leetcodeOrCodeforces"
                  value={formData.leetcodeOrCodeforces}
                  onChange={handleChange}
                  placeholder="e.g. leetcode.com/username or portfolio link"
                  className="form-input"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Statement of Purpose */}
          <div className="form-card-block">
            <div className="form-card-header">
              <span className="domain-badge-id">STEP 04</span>
              <h2 className="form-card-title">Statement of Purpose &amp; Goals <span className="required-star">*</span></h2>
            </div>

            <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>WHY DO YOU WANT TO JOIN CODELABS AND WHAT DO YOU AIM TO BUILD?</span>
              <span>{formData.statementOfPurpose.length} / 1500 chars</span>
            </label>

            <textarea
              name="statementOfPurpose"
              value={formData.statementOfPurpose}
              onChange={handleChange}
              placeholder="Tell us about your technical curiosity, projects you've explored or want to build, and how you want to contribute to the CodeLABS engineering culture at JMIT..."
              rows={6}
              maxLength={1500}
              className="form-input"
              style={{ resize: 'vertical', lineHeight: 1.6 }}
              required
            />
          </div>

          {/* Submit Action */}
          <div style={{ textAlign: 'center', marginTop: '2.5rem' }}>
            <button
              type="submit"
              disabled={submitting}
              className="btn-brutal btn-lg"
              style={{ padding: '1rem 3rem', fontSize: '1rem', opacity: submitting ? 0.6 : 1 }}
            >
              {submitting ? 'Verifying & Submitting to MongoDB...' : 'Submit Application &rarr;'}
            </button>
            <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.85rem' }}>
              PROTECTED BY CODELABS ORIGIN FIREWALL &bull; INSTANT RECEIPT GENERATION
            </div>
          </div>

        </form>
      </div>
    </main>
  );
}

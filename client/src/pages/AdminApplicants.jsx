import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { getApplicants, updateApplicantStatus, deleteApplicant, downloadCSV } from '../services/api';

const ADMIN_STORAGE_KEY = 'codelabs_apply_admin_key';
const DEFAULT_KEY = 'CodeLABS2026';

export default function AdminApplicants() {
  const [adminKey, setAdminKey] = useState(sessionStorage.getItem(ADMIN_STORAGE_KEY) || '');
  const [isAuth, setIsAuth] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');

  // Roster State
  const [applicants, setApplicants] = useState([]);
  const [stats, setStats] = useState({ totalAll: 0, countAI: 0, countDev: 0, countDSA: 0, countShortlisted: 0 });
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message: '' }
  
  // Filters
  const [domainFilter, setDomainFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedApplicant, setSelectedApplicant] = useState(null); // Modal detail view

  // Lock body scroll when modal is open
  useEffect(() => {
    if (selectedApplicant) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [selectedApplicant]);

  useEffect(() => {
    const key = adminKey.trim().toLowerCase();
    if (key === 'codelabs2026' || key === 'imperiumairways2025') {
      setIsAuth(true);
      fetchApplicantsList();
    }
  }, [adminKey, domainFilter, statusFilter, search, page]);

  // Auto-dismiss toast feedback after 4 seconds
  useEffect(() => {
    if (feedback) {
      const timer = setTimeout(() => setFeedback(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [feedback]);

  const fetchApplicantsList = () => {
    setLoading(true);
    getApplicants(domainFilter, statusFilter, search, page, adminKey || DEFAULT_KEY)
      .then(res => {
        if (res && res.data) {
          setApplicants(res.data);
          if (res.stats) setStats(res.stats);
        }
      })
      .catch(err => {
        console.error('Error fetching applicants:', err);
      })
      .finally(() => setLoading(false));
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const clean = passwordInput.trim();
    if (clean.toLowerCase() === 'codelabs2026' || clean.toLowerCase() === 'imperiumairways2025') {
      sessionStorage.setItem(ADMIN_STORAGE_KEY, clean);
      setAdminKey(clean);
      setIsAuth(true);
      setLoginError('');
    } else {
      setLoginError('Invalid administrative passkey.');
    }
  };

  const handleStatusChange = async (id, newStatus, candidateName = '') => {
    setUpdatingId(id);
    try {
      await updateApplicantStatus(id, newStatus, adminKey || DEFAULT_KEY);
      
      // Update local state immediately
      setApplicants(prev => prev.map(a => a._id === id ? { ...a, status: newStatus } : a));
      
      if (selectedApplicant && selectedApplicant._id === id) {
        setSelectedApplicant(prev => ({ ...prev, status: newStatus }));
      }

      setFeedback({
        type: 'success',
        message: `✓ Status updated to "${newStatus}" for ${candidateName || 'candidate'}!`
      });

      fetchApplicantsList();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: `Failed to update status: ${err.message}`
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete application for "${name}"?`)) return;
    try {
      await deleteApplicant(id, adminKey || DEFAULT_KEY);
      if (selectedApplicant && selectedApplicant._id === id) setSelectedApplicant(null);
      setFeedback({ type: 'success', message: `Application for "${name}" removed.` });
      fetchApplicantsList();
    } catch (err) {
      setFeedback({ type: 'error', message: `Delete failed: ${err.message}` });
    }
  };

  const handleExport = () => {
    downloadCSV(adminKey || DEFAULT_KEY);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Inducted (Accepted)':
        return { bg: 'rgba(34, 197, 94, 0.15)', border: 'rgba(34, 197, 94, 0.4)', color: '#4ade80', text: '✓ Inducted' };
      case 'Shortlisted for Review':
        return { bg: 'rgba(217, 119, 6, 0.15)', border: 'rgba(217, 119, 6, 0.4)', color: '#fbbf24', text: '★ Shortlisted' };
      case 'Rejected':
        return { bg: 'rgba(239, 68, 68, 0.15)', border: 'rgba(239, 68, 68, 0.4)', color: '#f87171', text: '✕ Rejected' };
      default:
        return { bg: 'rgba(255, 255, 255, 0.08)', border: 'rgba(255, 255, 255, 0.15)', color: '#b0aea5', text: 'Pending' };
    }
  };

  // 1. Password Gate
  if (!isAuth) {
    return (
      <main className="section" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem 1rem' }}>
        <div className="container" style={{ maxWidth: '440px' }}>
          <div 
            className="claude-card" 
            style={{ 
              background: 'var(--bg-surface)', 
              border: '1px solid var(--border-light)', 
              borderRadius: '16px',
              padding: '2.5rem 2rem', 
              boxShadow: 'var(--shadow-card)' 
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <img src="/assets/logo.png" alt="CodeLABS" style={{ height: '32px' }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '1.15rem', color: '#fff' }}>CodeLABS Admin</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--accent-red-bright)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Review Portal</div>
              </div>
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
              Enter administrative credentials to review candidate submissions, update statuses, and export candidate lists.
            </p>

            <form onSubmit={handleLogin}>
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.45rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Admin Passkey
                </label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter passkey..."
                  style={{
                    width: '100%',
                    padding: '0.75rem 0.9rem',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-light)',
                    borderRadius: '8px',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                  autoFocus
                />
              </div>

              {loginError && (
                <div style={{ color: '#f87171', fontSize: '0.8rem', marginBottom: '1rem', fontWeight: 600 }}>
                  {loginError}
                </div>
              )}

              <button type="submit" className="btn-white" style={{ width: '100%', justifyContent: 'center', padding: '0.75rem' }}>
                Unlock Review Portal &rarr;
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

  // 2. Admin Review Dashboard
  return (
    <main className="section" style={{ minHeight: '85vh', paddingBottom: '5rem', paddingTop: '3rem' }}>
      <div className="container">
        
        {/* Top Actions & Overview */}
        <div 
          className="claude-card" 
          style={{ 
            display: 'flex', 
            flexWrap: 'wrap', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            gap: '1.25rem', 
            marginBottom: '2rem', 
            background: 'var(--bg-surface)', 
            border: '1px solid var(--border-light)', 
            borderRadius: '16px',
            padding: '1.5rem 1.75rem', 
            boxShadow: 'var(--shadow-card)' 
          }}
        >
          <div>
            <div className="dark-pill" style={{ margin: 0, marginBottom: '0.5rem' }}>
              <span className="pill-dot"></span>
              <span>Intake Reviews</span>
            </div>
            <h1 className="font-serif" style={{ fontSize: '1.9rem', color: '#fff', margin: 0 }}>
              Candidate Applications <span className="serif-italic" style={{ color: 'var(--accent-red-bright)' }}>({stats.totalAll})</span>
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button onClick={handleExport} className="btn-outline btn-sm">
              📥 Export CSV
            </button>
            <button onClick={() => { sessionStorage.removeItem(ADMIN_STORAGE_KEY); setIsAuth(false); }} className="btn-outline btn-sm" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
              Lock Portal
            </button>
          </div>
        </div>

        {/* Dynamic Toast Feedback Notification */}
        {feedback && (
          <div style={{
            background: feedback.type === 'success' ? 'rgba(34, 197, 94, 0.12)' : 'rgba(239, 68, 68, 0.12)',
            border: `1px solid ${feedback.type === 'success' ? 'rgba(34, 197, 94, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`,
            borderRadius: '10px',
            padding: '0.9rem 1.25rem',
            marginBottom: '1.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span style={{ color: '#fff', fontSize: '0.9rem', fontWeight: 500 }}>{feedback.message}</span>
            <button onClick={() => setFeedback(null)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '1.2rem', fontWeight: 700 }}>&times;</button>
          </div>
        )}

        {/* Stats Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <div className="claude-card" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '12px', padding: '1.25rem' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Total Submissions</div>
            <div className="font-serif" style={{ fontSize: '1.8rem', fontWeight: 600, color: '#fff', marginTop: '0.25rem' }}>{stats.totalAll}</div>
          </div>
          <div className="claude-card" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '12px', padding: '1.25rem' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--accent-red-bright)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>AI &amp; Machine Learning</div>
            <div className="font-serif" style={{ fontSize: '1.8rem', fontWeight: 600, color: 'var(--accent-red-bright)', marginTop: '0.25rem' }}>{stats.countAI}</div>
          </div>
          <div className="claude-card" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '12px', padding: '1.25rem' }}>
            <div style={{ fontSize: '0.72rem', color: '#fbbf24', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Development (MERN/Java)</div>
            <div className="font-serif" style={{ fontSize: '1.8rem', fontWeight: 600, color: '#fbbf24', marginTop: '0.25rem' }}>{stats.countDev}</div>
          </div>
          <div className="claude-card" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-light)', borderRadius: '12px', padding: '1.25rem' }}>
            <div style={{ fontSize: '0.72rem', color: '#38bdf8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Technical (DSA &amp; CP)</div>
            <div className="font-serif" style={{ fontSize: '1.8rem', fontWeight: 600, color: '#38bdf8', marginTop: '0.25rem' }}>{stats.countDSA}</div>
          </div>
        </div>

        {/* Filter Bar */}
        <div style={{ marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'All Tracks' },
              { id: 'AI', label: 'AI & ML' },
              { id: 'Development', label: 'Development' },
              { id: 'DSA', label: 'DSA & CP' }
            ].map(tab => (
              <button
                key={tab.id}
                style={{
                  background: domainFilter === tab.id ? 'var(--text-primary)' : 'rgba(255, 255, 255, 0.05)',
                  color: domainFilter === tab.id ? '#141413' : 'var(--text-secondary)',
                  border: '1px solid var(--border-light)',
                  borderRadius: '20px',
                  padding: '0.35rem 0.9rem',
                  fontSize: '0.8rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                onClick={() => setDomainFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Search candidate name, roll no, ref ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '280px',
              padding: '0.5rem 0.9rem',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-light)',
              borderRadius: '20px',
              color: 'var(--text-primary)',
              fontSize: '0.82rem',
              outline: 'none'
            }}
          />
        </div>

        {/* Candidate Table */}
        <div 
          className="claude-card" 
          style={{ 
            background: 'var(--bg-surface)', 
            border: '1px solid var(--border-light)', 
            borderRadius: '16px',
            padding: '1.5rem', 
            boxShadow: 'var(--shadow-card)',
            overflow: 'hidden'
          }}
        >
          {loading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Loading applications...
            </div>
          ) : applicants.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              No applicants found matching filter criteria.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Ref ID</th>
                    <th>Candidate Name</th>
                    <th>Roll No</th>
                    <th>Department &amp; Year</th>
                    <th>Domain Track</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applicants.map(app => {
                    const badge = getStatusBadge(app.status);
                    const isUpdating = updatingId === app._id;
                    return (
                      <tr key={app._id}>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--accent-red-bright)', fontWeight: 600 }}>
                          {app.referenceId}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: '#fff' }}>{app.fullName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{app.collegeEmail}</div>
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>{app.collegeRollNo}</td>
                        <td style={{ fontSize: '0.82rem' }}>
                          <div>{app.department}</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{app.yearOfStudy}</div>
                        </td>
                        <td style={{ fontSize: '0.82rem', fontWeight: 500 }}>
                          {app.primaryDomain.replace(/ \(Track \d+\)/, '')}
                        </td>
                        <td>
                          <select
                            value={app.status}
                            disabled={isUpdating}
                            onChange={(e) => handleStatusChange(app._id, e.target.value, app.fullName)}
                            style={{
                              padding: '0.35rem 0.6rem',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              borderRadius: '6px',
                              background: badge.bg,
                              border: `1px solid ${badge.border}`,
                              color: badge.color,
                              outline: 'none',
                              cursor: 'pointer',
                              opacity: isUpdating ? 0.5 : 1
                            }}
                          >
                            <option value="Pending Review" style={{ background: '#141413', color: '#fff' }}>Pending Review</option>
                            <option value="Shortlisted for Review" style={{ background: '#141413', color: '#fff' }}>Shortlisted for Review</option>
                            <option value="Inducted (Accepted)" style={{ background: '#141413', color: '#fff' }}>Inducted (Accepted)</option>
                            <option value="Rejected" style={{ background: '#141413', color: '#fff' }}>Rejected</option>
                          </select>
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button
                            onClick={() => setSelectedApplicant(app)}
                            className="btn-outline btn-sm"
                            style={{ padding: '0.3rem 0.65rem', fontSize: '0.72rem', marginRight: '0.4rem' }}
                          >
                            View Details
                          </button>
                          <button
                            onClick={() => handleDelete(app._id, app.fullName)}
                            style={{
                              background: 'rgba(239, 68, 68, 0.12)',
                              border: '1px solid rgba(239, 68, 68, 0.3)',
                              color: '#f87171',
                              borderRadius: '6px',
                              padding: '0.3rem 0.65rem',
                              cursor: 'pointer',
                              fontSize: '0.72rem',
                              fontWeight: 600
                            }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Candidate Detail Modal via React Portal */}
        {selectedApplicant && ReactDOM.createPortal(
          <div
            id="sop-modal-overlay"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              backgroundColor: 'rgba(10, 10, 9, 0.85)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 2147483647,
              padding: '1.25rem',
              boxSizing: 'border-box'
            }}
            onClick={(e) => {
              if (e.target.id === 'sop-modal-overlay') setSelectedApplicant(null);
            }}
          >
            <div 
              className="claude-card"
              style={{
                background: '#181816',
                border: '1px solid var(--border-light)',
                borderRadius: '16px',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.75)',
                maxWidth: '720px',
                width: '100%',
                maxHeight: '90vh',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                zIndex: 2147483647,
                overflow: 'hidden'
              }}
            >
              {/* Modal Header */}
              <div style={{ padding: '1.25rem 1.75rem', borderBottom: '1px solid var(--border-light)', background: '#1c1b18', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-red-bright)', fontWeight: 600 }}>
                      {selectedApplicant.referenceId}
                    </span>
                    {(() => {
                      const b = getStatusBadge(selectedApplicant.status);
                      return (
                        <span style={{ fontSize: '0.7rem', fontWeight: 600, padding: '2px 8px', borderRadius: '4px', background: b.bg, border: `1px solid ${b.border}`, color: b.color }}>
                          {b.text}
                        </span>
                      );
                    })()}
                  </div>
                  <h2 className="font-serif" style={{ fontSize: '1.5rem', color: '#fff', marginTop: '0.25rem' }}>
                    {selectedApplicant.fullName}
                  </h2>
                </div>
                <button
                  onClick={() => setSelectedApplicant(null)}
                  style={{ background: 'transparent', border: '1px solid var(--border-light)', borderRadius: '6px', color: 'var(--text-secondary)', fontSize: '1.25rem', cursor: 'pointer', padding: '0.25rem 0.65rem' }}
                  aria-label="Close"
                >
                  &times;
                </button>
              </div>

              {/* Modal Scrollable Body */}
              <div style={{ padding: '1.75rem', overflowY: 'auto', flex: '1 1 auto' }}>
                
                {/* Academic Matrix Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem', background: '#141413', border: '1px solid var(--border-light)', borderRadius: '10px', padding: '1.25rem' }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Roll Number</div>
                    <div style={{ color: '#fff', fontWeight: 600, fontSize: '0.9rem', marginTop: '0.2rem' }}>{selectedApplicant.collegeRollNo}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Email Address</div>
                    <div style={{ color: '#fff', fontWeight: 600, fontSize: '0.9rem', marginTop: '0.2rem', wordBreak: 'break-all' }}>{selectedApplicant.collegeEmail}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Department &amp; Year</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.2rem' }}>{selectedApplicant.department} &bull; {selectedApplicant.yearOfStudy}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Phone / WhatsApp</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.2rem' }}>{selectedApplicant.phone || 'Not provided'}</div>
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Primary Domain Track</div>
                    <div style={{ color: 'var(--accent-red-bright)', fontWeight: 600, fontSize: '0.95rem', marginTop: '0.2rem' }}>{selectedApplicant.primaryDomain}</div>
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Experience Level</div>
                    <div style={{ color: '#fbbf24', fontWeight: 600, fontSize: '0.85rem', marginTop: '0.2rem' }}>{selectedApplicant.experienceLevel}</div>
                  </div>
                </div>

                {/* Profiles Box */}
                {(selectedApplicant.githubProfile || selectedApplicant.leetcodeOrCodeforces) && (
                  <div style={{ background: '#141413', padding: '1rem', border: '1px solid var(--border-light)', borderRadius: '10px', marginBottom: '1.5rem' }}>
                    {selectedApplicant.githubProfile && (
                      <div style={{ marginBottom: '0.4rem', fontSize: '0.85rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>GitHub: </span>
                        <a href={selectedApplicant.githubProfile} target="_blank" rel="noopener noreferrer" style={{ color: '#38bdf8', textDecoration: 'none' }}>
                          {selectedApplicant.githubProfile} &rarr;
                        </a>
                      </div>
                    )}
                    {selectedApplicant.leetcodeOrCodeforces && (
                      <div style={{ fontSize: '0.85rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Coding Profile / Portfolio: </span>
                        <span style={{ color: '#fbbf24' }}>{selectedApplicant.leetcodeOrCodeforces}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Statement of Purpose */}
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                    Candidate Statement of Purpose
                  </div>
                  <div style={{ background: '#141413', border: '1px solid var(--border-light)', borderRadius: '10px', padding: '1.25rem', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.7, whiteSpace: 'pre-wrap', maxHeight: '220px', overflowY: 'auto' }}>
                    {selectedApplicant.statementOfPurpose}
                  </div>
                </div>
              </div>

              {/* Modal Action Footer */}
              <div style={{ padding: '1.25rem 1.75rem', borderTop: '1px solid var(--border-light)', background: '#1c1b18', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Set Status:</span>
                  <button
                    onClick={() => handleStatusChange(selectedApplicant._id, 'Shortlisted for Review', selectedApplicant.fullName)}
                    style={{ background: 'rgba(217, 119, 6, 0.2)', border: '1px solid rgba(217, 119, 6, 0.5)', color: '#fbbf24', borderRadius: '6px', padding: '0.35rem 0.75rem', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}
                  >
                    ★ Shortlist
                  </button>
                  <button
                    onClick={() => handleStatusChange(selectedApplicant._id, 'Inducted (Accepted)', selectedApplicant.fullName)}
                    style={{ background: 'rgba(34, 197, 94, 0.2)', border: '1px solid rgba(34, 197, 94, 0.5)', color: '#4ade80', borderRadius: '6px', padding: '0.35rem 0.75rem', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}
                  >
                    ✓ Induct
                  </button>
                  <button
                    onClick={() => handleStatusChange(selectedApplicant._id, 'Rejected', selectedApplicant.fullName)}
                    style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#f87171', borderRadius: '6px', padding: '0.35rem 0.75rem', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}
                  >
                    ✕ Reject
                  </button>
                  <button
                    onClick={() => handleStatusChange(selectedApplicant._id, 'Pending Review', selectedApplicant.fullName)}
                    style={{ background: 'rgba(255, 255, 255, 0.08)', border: '1px solid rgba(255, 255, 255, 0.15)', color: '#b0aea5', borderRadius: '6px', padding: '0.35rem 0.75rem', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}
                  >
                    ↺ Reset
                  </button>
                </div>

                <button onClick={() => setSelectedApplicant(null)} className="btn-outline btn-sm">
                  Close
                </button>
              </div>

            </div>
          </div>,
          document.body
        )}

      </div>
    </main>
  );
}

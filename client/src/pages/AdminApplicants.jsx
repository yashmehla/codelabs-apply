import React, { useState, useEffect } from 'react';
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
  
  // Filters
  const [domainFilter, setDomainFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedApplicant, setSelectedApplicant] = useState(null); // Modal detail view

  useEffect(() => {
    const key = adminKey.trim().toLowerCase();
    if (key === 'codelabs2026' || key === 'imperiumairways2025') {
      setIsAuth(true);
      fetchApplicantsList();
    }
  }, [adminKey, domainFilter, statusFilter, search, page]);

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

  const handleStatusChange = async (id, newStatus) => {
    try {
      await updateApplicantStatus(id, newStatus, adminKey || DEFAULT_KEY);
      fetchApplicantsList();
      if (selectedApplicant && selectedApplicant._id === id) {
        setSelectedApplicant(prev => ({ ...prev, status: newStatus }));
      }
    } catch (err) {
      alert(`Failed to update status: ${err.message}`);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete application for "${name}"?`)) return;
    try {
      await deleteApplicant(id, adminKey || DEFAULT_KEY);
      if (selectedApplicant && selectedApplicant._id === id) setSelectedApplicant(null);
      fetchApplicantsList();
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const handleExport = () => {
    downloadCSV(adminKey || DEFAULT_KEY);
  };

  // 1. Password Gate
  if (!isAuth) {
    return (
      <main className="section" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="container" style={{ maxWidth: '440px' }}>
          <div style={{ background: 'rgba(10, 14, 22, 0.95)', border: '1px solid var(--border-bold)', padding: '2.5rem 2rem', boxShadow: 'var(--shadow-black-lg)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <img src="/assets/logo.png" alt="CodeLABS" style={{ height: '36px', border: '1px solid var(--border-bold)', padding: '2px', background: '#000' }} />
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: '1.25rem', color: '#fff' }}>CodeLABS Admin</div>
                <div className="mono text-accent" style={{ fontSize: '0.65rem', fontWeight: 800 }}>APPLICANT REVIEW PORTAL</div>
              </div>
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
              Enter administrative credentials to review candidate submissions, manage statuses, and export candidate data.
            </p>

            <form onSubmit={handleLogin}>
              <div style={{ marginBottom: '1.25rem' }}>
                <label className="mono" style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 800, marginBottom: '0.45rem' }}>
                  ADMIN PASSCODE:
                </label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter administrative passkey..."
                  className="search-input-field"
                  style={{ width: '100%', padding: '0.75rem 0.9rem', fontSize: '0.9rem' }}
                  autoFocus
                />
              </div>

              {loginError && (
                <div style={{ color: 'var(--accent-red-bright)', fontSize: '0.8rem', fontFamily: 'var(--font-mono)', marginBottom: '1rem', fontWeight: 700 }}>
                  {loginError}
                </div>
              )}

              <button type="submit" className="btn-brutal" style={{ width: '100%', padding: '0.75rem' }}>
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
    <main className="section" style={{ minHeight: '85vh', paddingBottom: '4rem' }}>
      <div className="container">
        
        {/* Top Actions & Overview */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '2rem', background: 'rgba(10, 14, 22, 0.92)', border: '1px solid var(--border-bold)', padding: '1.25rem 1.5rem', boxShadow: 'var(--shadow-black)' }}>
          <div>
            <div className="section-eyebrow" style={{ color: 'var(--accent-red-bright)' }}>CODELABS INTAKE REVIEWS</div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 900, color: '#fff' }}>
              Candidate Applications ({stats.totalAll})
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button onClick={handleExport} className="btn-brutal btn-dark btn-sm">
              📥 Export All to CSV / Excel
            </button>
            <button onClick={() => { sessionStorage.removeItem(ADMIN_STORAGE_KEY); setIsAuth(false); }} className="btn-brutal btn-sm" style={{ background: '#1e293b' }}>
              Lock Portal
            </button>
          </div>
        </div>

        {/* Stats Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <div style={{ background: 'rgba(10, 14, 22, 0.92)', border: '1px solid var(--border-bold)', padding: '1.15rem' }}>
            <div className="mono text-muted" style={{ fontSize: '0.68rem', fontWeight: 800 }}>TOTAL SUBMISSIONS</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 900, color: '#fff' }}>{stats.totalAll}</div>
          </div>
          <div style={{ background: 'rgba(10, 14, 22, 0.92)', border: '1px solid var(--border-bold)', padding: '1.15rem' }}>
            <div className="mono text-accent" style={{ fontSize: '0.68rem', fontWeight: 800 }}>AI &amp; MACHINE LEARNING</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 900, color: 'var(--accent-red-bright)' }}>{stats.countAI}</div>
          </div>
          <div style={{ background: 'rgba(10, 14, 22, 0.92)', border: '1px solid var(--border-bold)', padding: '1.15rem' }}>
            <div className="mono" style={{ fontSize: '0.68rem', color: 'var(--accent-yellow)', fontWeight: 800 }}>DEVELOPMENT (MERN/JAVA)</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 900, color: 'var(--accent-yellow)' }}>{stats.countDev}</div>
          </div>
          <div style={{ background: 'rgba(10, 14, 22, 0.92)', border: '1px solid var(--border-bold)', padding: '1.15rem' }}>
            <div className="mono" style={{ fontSize: '0.68rem', color: 'var(--accent-cyan)', fontWeight: 800 }}>TECHNICAL (DSA/CP)</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 900, color: 'var(--accent-cyan)' }}>{stats.countDSA}</div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="filter-bar" style={{ marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="filter-btn-group">
            {[
              { id: 'all', label: 'All Tracks' },
              { id: 'AI', label: 'AI & ML' },
              { id: 'Development', label: 'Development' },
              { id: 'DSA', label: 'DSA & CP' }
            ].map(tab => (
              <button
                key={tab.id}
                className={`filter-chip ${domainFilter === tab.id ? 'active' : ''}`}
                onClick={() => setDomainFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Search by Name, Roll No, or Ref ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input-field"
            style={{ width: '280px', padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
          />
        </div>

        {/* Candidate Table */}
        <div style={{ background: 'rgba(10, 14, 22, 0.94)', border: '1px solid var(--border-bold)', padding: '1.5rem', boxShadow: 'var(--shadow-black)' }}>
          {loading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--accent-red-bright)', fontFamily: 'var(--font-mono)' }}>
              Loading applications from MongoDB...
            </div>
          ) : applicants.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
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
                  {applicants.map(app => (
                    <tr key={app._id}>
                      <td className="mono text-accent" style={{ fontWeight: 800, fontSize: '0.78rem' }}>
                        {app.referenceId}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#fff' }}>{app.fullName}</div>
                        <div className="mono text-muted" style={{ fontSize: '0.68rem' }}>{app.collegeEmail}</div>
                      </td>
                      <td className="mono" style={{ fontWeight: 700 }}>{app.collegeRollNo}</td>
                      <td style={{ fontSize: '0.8rem' }}>
                        <div>{app.department}</div>
                        <div className="mono text-muted" style={{ fontSize: '0.68rem' }}>{app.yearOfStudy}</div>
                      </td>
                      <td style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                        {app.primaryDomain.replace(/ \(Track \d+\)/, '')}
                      </td>
                      <td>
                        <select
                          value={app.status}
                          onChange={(e) => handleStatusChange(app._id, e.target.value)}
                          className="form-input form-select"
                          style={{
                            padding: '0.3rem 0.5rem',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            background: app.status === 'Shortlisted for Review' ? 'rgba(251, 191, 36, 0.2)' : (app.status === 'Inducted (Accepted)' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(15, 23, 42, 0.8)'),
                            borderColor: app.status === 'Shortlisted for Review' ? '#fbbf24' : (app.status === 'Inducted (Accepted)' ? '#22c55e' : 'var(--border-bold)'),
                            color: '#fff'
                          }}
                        >
                          <option value="Pending Review">Pending Review</option>
                          <option value="Shortlisted for Review">Shortlisted for Review</option>
                          <option value="Inducted (Accepted)">Inducted (Accepted)</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          onClick={() => setSelectedApplicant(app)}
                          className="btn-brutal btn-sm"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.7rem', marginRight: '0.4rem' }}
                        >
                          View Full SOP
                        </button>
                        <button
                          onClick={() => handleDelete(app._id, app.fullName)}
                          className="mono"
                          style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #ef4444', color: '#ef4444', padding: '0.3rem 0.65rem', cursor: 'pointer', fontSize: '0.7rem', fontWeight: 800 }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal: Full Application Detail View */}
        {selectedApplicant && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1.25rem'
          }}>
            <div style={{
              background: 'rgba(10, 14, 22, 0.98)',
              border: '2px solid var(--accent-red)',
              boxShadow: 'var(--shadow-black-lg)',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '2rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-dim)', paddingBottom: '0.85rem' }}>
                <div>
                  <span className="domain-badge-id">{selectedApplicant.referenceId}</span>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 900, color: '#fff', marginTop: '0.35rem' }}>
                    {selectedApplicant.fullName}
                  </h2>
                </div>
                <button
                  onClick={() => setSelectedApplicant(null)}
                  style={{ background: 'none', border: 'none', color: '#fff', fontSize: '1.5rem', cursor: 'pointer', fontWeight: 800 }}
                >
                  &times;
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <div className="mono text-muted" style={{ fontSize: '0.68rem' }}>ROLL NUMBER:</div>
                  <div style={{ color: '#fff', fontWeight: 700 }}>{selectedApplicant.collegeRollNo}</div>
                </div>
                <div>
                  <div className="mono text-muted" style={{ fontSize: '0.68rem' }}>EMAIL:</div>
                  <div style={{ color: '#fff', fontWeight: 700 }}>{selectedApplicant.collegeEmail}</div>
                </div>
                <div>
                  <div className="mono text-muted" style={{ fontSize: '0.68rem' }}>DEPARTMENT &amp; YEAR:</div>
                  <div style={{ color: '#fff' }}>{selectedApplicant.department} &bull; {selectedApplicant.yearOfStudy}</div>
                </div>
                <div>
                  <div className="mono text-muted" style={{ fontSize: '0.68rem' }}>PRIMARY DOMAIN:</div>
                  <div className="text-accent" style={{ fontWeight: 800 }}>{selectedApplicant.primaryDomain}</div>
                </div>
              </div>

              {/* Profiles */}
              {(selectedApplicant.githubProfile || selectedApplicant.leetcodeOrCodeforces) && (
                <div style={{ background: '#000', padding: '0.85rem 1rem', border: '1px solid var(--border-bold)', marginBottom: '1.5rem' }}>
                  {selectedApplicant.githubProfile && (
                    <div style={{ marginBottom: '0.35rem', fontSize: '0.82rem' }}>
                      <span className="mono text-muted">GitHub: </span>
                      <a href={selectedApplicant.githubProfile} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-cyan)' }}>
                        {selectedApplicant.githubProfile}
                      </a>
                    </div>
                  )}
                  {selectedApplicant.leetcodeOrCodeforces && (
                    <div style={{ fontSize: '0.82rem' }}>
                      <span className="mono text-muted">Coding Profile: </span>
                      <span style={{ color: 'var(--accent-yellow)' }}>{selectedApplicant.leetcodeOrCodeforces}</span>
                    </div>
                  )}
                </div>
              )}

              {/* SOP */}
              <div style={{ marginBottom: '1.5rem' }}>
                <div className="mono text-accent" style={{ fontSize: '0.72rem', fontWeight: 800, marginBottom: '0.45rem' }}>
                  STATEMENT OF PURPOSE:
                </div>
                <div style={{ background: 'rgba(6, 8, 12, 0.95)', border: '1px solid var(--border-bold)', padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                  {selectedApplicant.statementOfPurpose}
                </div>
              </div>

              {/* Footer Modal Actions */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => handleStatusChange(selectedApplicant._id, 'Shortlisted for Review')} className="btn-brutal btn-sm" style={{ background: '#d97706', borderColor: '#d97706' }}>
                    Mark Shortlisted
                  </button>
                  <button onClick={() => handleStatusChange(selectedApplicant._id, 'Inducted (Accepted)')} className="btn-brutal btn-sm" style={{ background: '#16a34a', borderColor: '#16a34a' }}>
                    Mark Inducted
                  </button>
                </div>
                <button onClick={() => setSelectedApplicant(null)} className="btn-brutal btn-dark btn-sm">
                  Close Detail
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </main>
  );
}

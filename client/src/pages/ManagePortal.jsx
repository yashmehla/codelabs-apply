import React, { useState, useEffect, useMemo, useCallback } from 'react';
import ReactDOM from 'react-dom';
import { DEFAULT_COHORT_CONFIG, slugifyCohort } from '../config/cohort';

const STORAGE_KEY = 'codelabs_manage_secret';

const STATUS_META = {
  pending: {
    label: 'Pending',
    color: '#94a3b8',
    bg: 'rgba(148, 163, 184, 0.12)',
    border: 'rgba(148, 163, 184, 0.3)'
  },
  shortlisted: {
    label: 'Shortlisted',
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.14)',
    border: 'rgba(56, 189, 248, 0.4)'
  },
  not_shortlisted: {
    label: 'Not Shortlisted',
    color: '#fb923c',
    bg: 'rgba(251, 146, 60, 0.14)',
    border: 'rgba(251, 146, 60, 0.35)'
  },
  selected: {
    label: 'Selected',
    color: '#34d399',
    bg: 'rgba(52, 211, 153, 0.16)',
    border: 'rgba(52, 211, 153, 0.45)'
  },
  not_selected: {
    label: 'Not Selected',
    color: '#f43f5e',
    bg: 'rgba(244, 63, 94, 0.14)',
    border: 'rgba(244, 63, 94, 0.38)'
  }
};

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function isUrl(value) {
  return typeof value === 'string' && /^https?:\/\/\S+$/i.test(value.trim());
}

async function parseJsonSafe(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Server returned ${res.status} ${res.statusText || 'Error'}: ${text.slice(0, 140)}`);
  }
}

export default function ManagePortal({ cohortConfig = DEFAULT_COHORT_CONFIG, onConfigUpdated }) {
  const [secretKey, setSecretKey] = useState(() => sessionStorage.getItem(STORAGE_KEY) || '');
  const [passwordInput, setPasswordInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isAuthed, setIsAuthed] = useState(false);

  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [submissions, setSubmissions] = useState([]);
  const [stats, setStats] = useState(null);
  const [storageMode, setStorageMode] = useState('');
  const [formId, setFormId] = useState('');

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cfgName, setCfgName] = useState(cohortConfig.cohortName || 'Winter 2K27');
  const [cfgFormId, setCfgFormId] = useState(cohortConfig.tallyFormId || 'e5aP7o');
  const [cfgOpen, setCfgOpen] = useState(cohortConfig.intakesOpen !== false);
  const [savingCfg, setSavingCfg] = useState(false);
  const [dbInfo, setDbInfo] = useState(null);
  const [resettingDb, setResettingDb] = useState(false);

  const [statusFilter, setStatusFilter] = useState('all');
  const [breakdownFilter, setBreakdownFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [toast, setToast] = useState(null);

  const [activeCandidate, setActiveCandidate] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const fetchData = useCallback(async (keyToUse) => {
    if (!keyToUse) return;
    setLoading(true);
    setFetchError('');
    try {
      const res = await fetch('/api/manage/submissions', {
        headers: { 'x-management-key': keyToUse }
      });
      if (res.status === 401) {
        sessionStorage.removeItem(STORAGE_KEY);
        setSecretKey('');
        setIsAuthed(false);
        setAuthError('Session expired or invalid password.');
        return;
      }
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to load submissions from Tally.');
      }
      setSubmissions(data.submissions || []);
      setStats(data.stats || null);
      setStorageMode(data.storageMode || '');
      setFormId(data.formId || '');
      if (data.cohortConfig) {
        setCfgName(data.cohortConfig.cohortName || 'Winter 2K27');
        setCfgFormId(data.cohortConfig.tallyFormId || 'e5aP7o');
        setCfgOpen(data.cohortConfig.intakesOpen !== false);
        if (onConfigUpdated) onConfigUpdated(data.cohortConfig);
      }
      setIsAuthed(true);
    } catch (err) {
      setFetchError(err.message || 'Unable to connect to management API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (secretKey) {
      fetchData(secretKey);
    }
  }, [secretKey, fetchData]);

  // Lock scroll & handle Escape when detail modal is open
  useEffect(() => {
    if (!activeCandidate) return undefined;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveCandidate(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeCandidate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const trimmed = passwordInput.trim();
    if (!trimmed) {
      setAuthError('Please enter the management password.');
      return;
    }

    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/manage/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: trimmed })
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        setAuthError(data.message || 'Invalid management password.');
        return;
      }
      sessionStorage.setItem(STORAGE_KEY, trimmed);
      setIsAuthed(true);
      setSecretKey(trimmed);
      setPasswordInput('');
    } catch (err) {
      setAuthError(err.message || 'Unable to reach authentication server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(STORAGE_KEY);
    setSecretKey('');
    setIsAuthed(false);
    setSubmissions([]);
    setStats(null);
    setActiveCandidate(null);
  };

  const recomputeStatusCounts = (list) => {
    const byStatus = {
      pending: 0,
      shortlisted: 0,
      not_shortlisted: 0,
      selected: 0,
      not_selected: 0
    };
    for (const item of list) {
      byStatus[item.status] = (byStatus[item.status] || 0) + 1;
    }
    return byStatus;
  };

  const handleStatusChange = async (submissionId, newStatus, optionalNote) => {
    setUpdatingId(submissionId);
    try {
      const payload = { submissionId, status: newStatus };
      if (optionalNote !== undefined) payload.note = optionalNote;

      const res = await fetch('/api/manage/status', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-management-key': secretKey
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to update status.');
      }

      const updatedRecord = data.record;
      setSubmissions((prev) => {
        const next = prev.map((s) =>
          s.id === submissionId
            ? {
                ...s,
                status: updatedRecord.status,
                note: updatedRecord.note,
                updatedAt: updatedRecord.updatedAt
              }
            : s
        );
        setStats((prevStats) =>
          prevStats ? { ...prevStats, byStatus: recomputeStatusCounts(next) } : prevStats
        );
        return next;
      });

      if (activeCandidate && activeCandidate.id === submissionId) {
        setActiveCandidate((prev) =>
          prev
            ? {
                ...prev,
                status: updatedRecord.status,
                note: updatedRecord.note,
                updatedAt: updatedRecord.updatedAt
              }
            : null
        );
      }

      showToast('success', `Marked as ${STATUS_META[newStatus]?.label || newStatus}`);
    } catch (err) {
      showToast('error', err.message || 'Status update failed.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSaveNote = async () => {
    if (!activeCandidate) return;
    setSavingNote(true);
    await handleStatusChange(activeCandidate.id, activeCandidate.status, noteDraft);
    setSavingNote(false);
  };

  const handleExportCSV = async () => {
    try {
      const res = await fetch('/api/manage/export', {
        headers: { 'x-management-key': secretKey }
      });
      if (!res.ok) throw new Error('Export failed.');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const slug = slugifyCohort(cohortConfig.cohortName) || 'cohort';
      link.setAttribute('download', `CodeLABS_${slug}_Applicants.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast('success', 'CSV exported successfully.');
    } catch (err) {
      showToast('error', err.message || 'Unable to export CSV.');
    }
  };

  const primaryBreakdown = stats?.breakdowns?.[0] || null;

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return submissions.filter((sub) => {
      if (statusFilter !== 'all' && sub.status !== statusFilter) return false;

      if (breakdownFilter !== 'all' && primaryBreakdown) {
        const ans = sub.answers.find((a) => a.questionId === primaryBreakdown.questionId);
        if (!ans || !ans.value.toLowerCase().includes(breakdownFilter.toLowerCase())) {
          return false;
        }
      }

      if (!q) return true;
      if (sub.id.toLowerCase().includes(q)) return true;
      if ((sub.note || '').toLowerCase().includes(q)) return true;
      return sub.answers.some(
        (a) =>
          (a.value || '').toLowerCase().includes(q) ||
          (a.title || '').toLowerCase().includes(q)
      );
    });
  }, [submissions, statusFilter, breakdownFilter, primaryBreakdown, searchQuery]);

  const openCandidateModal = (candidate) => {
    setActiveCandidate(candidate);
    setNoteDraft(candidate.note || '');
  };

  const openSettingsModal = async () => {
    setCfgName(cohortConfig.cohortName || 'Winter 2K27');
    setCfgFormId(cohortConfig.tallyFormId || 'e5aP7o');
    setCfgOpen(cohortConfig.intakesOpen !== false);
    setSettingsOpen(true);
    try {
      const res = await fetch('/api/manage/db-status', {
        headers: { 'x-management-key': secretKey }
      });
      if (res.ok) {
        const data = await res.json();
        setDbInfo(data.db || null);
      }
    } catch {
      // ignore diagnostics error
    }
  };

  const handleSaveCohortSettings = async (e) => {
    e.preventDefault();
    setSavingCfg(true);
    try {
      const res = await fetch('/api/manage/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-management-key': secretKey
        },
        body: JSON.stringify({
          cohortName: cfgName,
          tallyFormId: cfgFormId,
          intakesOpen: cfgOpen
        })
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to save cohort settings.');
      }
      if (onConfigUpdated && data.config) onConfigUpdated(data.config);
      showToast('success', `Active cohort updated to ${data.config.cohortName}`);
      setSettingsOpen(false);
      fetchData(secretKey);
    } catch (err) {
      showToast('error', err.message || 'Could not save cohort settings.');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleResetCohortToEnv = async () => {
    setSavingCfg(true);
    try {
      const res = await fetch('/api/manage/config', {
        method: 'DELETE',
        headers: { 'x-management-key': secretKey }
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to reset cohort settings.');
      }
      if (onConfigUpdated && data.config) onConfigUpdated(data.config);
      showToast('success', 'Reverted to Vercel environment defaults.');
      setSettingsOpen(false);
      fetchData(secretKey);
    } catch (err) {
      showToast('error', err.message || 'Reset failed.');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleResetDbCache = async () => {
    setResettingDb(true);
    try {
      const res = await fetch('/api/manage/db-reset', {
        method: 'POST',
        headers: { 'x-management-key': secretKey }
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'DB reconnect failed.');
      }
      setDbInfo(data.db || null);
      showToast('success', data.db?.connected ? 'MongoDB reconnected cleanly.' : 'DB cache cleared.');
      fetchData(secretKey);
    } catch (err) {
      showToast('error', err.message || 'DB reset failed.');
    } finally {
      setResettingDb(false);
    }
  };

  // Unauthenticated Passkey Gate
  if (!isAuthed) {
    return (
      <main className="section" style={{ minHeight: '78vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="container" style={{ maxWidth: '460px' }}>
          <div className="claude-card" style={{ padding: '2.25rem' }}>
            <div style={{ marginBottom: '1.5rem' }}>
              <span style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.72rem',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'var(--accent-ice)'
              }}>
                CodeLABS &bull; {cohortConfig.cohortName}
              </span>
              <h1 className="font-serif" style={{ fontSize: '2rem', color: 'var(--text-primary)', marginTop: '0.35rem', lineHeight: 1.2 }}>
                Management <span className="serif-italic" style={{ color: 'var(--accent-red-bright)' }}>Portal</span>
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
                Enter the management password to review Tally applications, analytics, and candidate selections.
              </p>
            </div>

            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label htmlFor="manage-password" style={{ display: 'block', fontSize: '0.78rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.45rem' }}>
                  Management Password
                </label>
                <input
                  id="manage-password"
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter secret passkey..."
                  className="manage-input"
                  autoFocus
                />
              </div>

              {(authError || fetchError) && (
                <div style={{
                  background: 'rgba(244, 63, 94, 0.12)',
                  border: '1px solid rgba(244, 63, 94, 0.35)',
                  color: '#fda4af',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  fontSize: '0.84rem'
                }}>
                  {authError || fetchError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading || loading}
                className="btn-white"
                style={{ width: '100%', padding: '0.72rem 1.25rem', marginTop: '0.25rem' }}
              >
                {authLoading ? 'Verifying...' : loading ? 'Loading Portal...' : 'Unlock Management Portal'}
              </button>
            </form>
          </div>
        </div>
        {/* Cohort Settings & DB Modal */}
      {settingsOpen &&
        ReactDOM.createPortal(
          <div className="manage-modal-backdrop" onClick={() => setSettingsOpen(false)}>
            <div
              className="claude-card manage-modal-card"
              style={{ maxWidth: '540px' }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Cohort Settings"
            >
              <div className="manage-modal-header">
                <div>
                  <div style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-ice)' }}>
                    PORTAL CONFIGURATION
                  </div>
                  <h2 className="font-serif" style={{ fontSize: '1.6rem', color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                    Cohort &amp; Database Settings
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="btn-outline btn-sm"
                >
                  Close
                </button>
              </div>

              <form onSubmit={handleSaveCohortSettings} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label htmlFor="cfg-cohort-name" style={{ display: 'block', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                    Cohort / Hiring Name (e.g. Winter 2K27, Fall 2K27)
                  </label>
                  <input
                    id="cfg-cohort-name"
                    type="text"
                    value={cfgName}
                    onChange={(e) => setCfgName(e.target.value)}
                    className="manage-input"
                    style={{ width: '100%' }}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="cfg-tally-id" style={{ display: 'block', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                    Tally Form ID (from tally.so/embed/&lt;ID&gt;)
                  </label>
                  <input
                    id="cfg-tally-id"
                    type="text"
                    value={cfgFormId}
                    onChange={(e) => setCfgFormId(e.target.value)}
                    className="manage-input"
                    style={{ width: '100%', fontFamily: 'var(--font-mono)' }}
                    required
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                  <input
                    type="checkbox"
                    checked={cfgOpen}
                    onChange={(e) => setCfgOpen(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: '#38bdf8' }}
                  />
                  <span>Intakes Open (uncheck to close public portal)</span>
                </label>

                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                  <button type="submit" disabled={savingCfg} className="btn-white btn-sm">
                    {savingCfg ? 'Saving...' : 'Save Cohort Settings'}
                  </button>
                  <button type="button" disabled={savingCfg} onClick={handleResetCohortToEnv} className="btn-outline btn-sm">
                    Reset to Env Defaults
                  </button>
                </div>
              </form>

              <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid rgba(186, 230, 253, 0.1)' }}>
                <div style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                  MongoDB Connection &amp; Cache
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                  {dbInfo ? (
                    dbInfo.connected ? (
                      <span>Connected to <strong style={{ color: '#34d399' }}>{dbInfo.dbName || 'MongoDB'}</strong> ({dbInfo.host})</span>
                    ) : dbInfo.configured ? (
                      <span style={{ color: '#fda4af' }}>Configured but disconnected: {dbInfo.error || 'Unknown error'}</span>
                    ) : (
                      <span>MONGODB_URI not set (using temporary storage)</span>
                    )
                  ) : (
                    <span>Storage mode: {storageMode || 'checking...'}</span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={resettingDb}
                  onClick={handleResetDbCache}
                  className="btn-outline btn-sm"
                >
                  {resettingDb ? 'Reconnecting...' : 'Reconnect DB & Clear Cache'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </main>
    );
  }

  const byStatus = stats?.byStatus || {
    pending: 0,
    shortlisted: 0,
    not_shortlisted: 0,
    selected: 0,
    not_selected: 0
  };
  const maxDailyCount = Math.max(1, ...(stats?.byDate || []).map((d) => d.count));

  return (
    <main className="section" style={{ minHeight: '84vh', paddingTop: '2.5rem', paddingBottom: '4.5rem' }}>
      <div className="container">
        {/* Toast Notification */}
        {toast && (
          <div className={`manage-toast ${toast.type === 'error' ? 'is-error' : 'is-success'}`}>
            {toast.message}
          </div>
        )}

        {/* Header Row */}
        <div className="manage-header-row">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
              <span className="pulse-indicator-emerald"></span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-ice)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Live Tally Sync {formId ? `• Form ${formId}` : ''}
              </span>
              {storageMode && (
                <span className="manage-storage-tag" title={storageMode === 'mongodb' ? 'Statuses persisted in MongoDB' : 'Temporary storage; configure MONGODB_URI for permanent cloud persistence'}>
                  {storageMode === 'mongodb' ? 'Cloud DB Synced' : 'Temp Storage (No MONGODB_URI)'}
                </span>
              )}
            </div>
            <h1 className="font-serif" style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.75rem)', color: 'var(--text-primary)', lineHeight: 1.15 }}>
              {cohortConfig.cohortName} <span className="serif-italic" style={{ color: 'var(--accent-red-bright)' }}>Management</span>
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={openSettingsModal}
              className="btn-outline btn-sm"
            >
              Cohort Settings
            </button>
            <button
              type="button"
              onClick={() => fetchData(secretKey)}
              disabled={loading}
              className="btn-outline btn-sm"
            >
              {loading ? 'Syncing...' : 'Refresh Tally'}
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={submissions.length === 0}
              className="btn-white btn-sm"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-outline btn-sm"
              style={{ borderColor: 'rgba(244, 63, 94, 0.35)', color: '#fda4af' }}
            >
              Lock
            </button>
          </div>
        </div>

        {/* Error Banner */}
        {fetchError && (
          <div className="claude-card" style={{ padding: '1.15rem 1.4rem', marginBottom: '1.5rem', borderColor: 'rgba(244, 63, 94, 0.45)', background: 'rgba(127, 29, 29, 0.25)' }}>
            <div style={{ color: '#fecdd3', fontWeight: 600, fontSize: '0.92rem' }}>
              Could not load submissions
            </div>
            <div style={{ color: '#fda4af', fontSize: '0.84rem', marginTop: '0.25rem' }}>
              {fetchError}
            </div>
          </div>
        )}

        {/* Top KPI Stats Grid */}
        <div className="manage-stats-grid">
          <div className="claude-card manage-stat-card">
            <div className="manage-stat-label">Total Applicants</div>
            <div className="manage-stat-value">{stats?.total ?? 0}</div>
            <div className="manage-stat-sub">
              {stats?.completed ?? 0} completed &bull; {stats?.partial ?? 0} partial
            </div>
          </div>

          <div className="claude-card manage-stat-card">
            <div className="manage-stat-label">Shortlisted</div>
            <div className="manage-stat-value" style={{ color: '#38bdf8' }}>{byStatus.shortlisted}</div>
            <div className="manage-stat-sub">
              {stats?.total ? `${Math.round((byStatus.shortlisted / stats.total) * 100)}% of total` : '0% of total'}
            </div>
          </div>

          <div className="claude-card manage-stat-card">
            <div className="manage-stat-label">Selected</div>
            <div className="manage-stat-value" style={{ color: '#34d399' }}>{byStatus.selected}</div>
            <div className="manage-stat-sub">
              {stats?.total ? `${Math.round((byStatus.selected / stats.total) * 100)}% final rate` : '0% final rate'}
            </div>
          </div>

          <div className="claude-card manage-stat-card">
            <div className="manage-stat-label">Pending Review</div>
            <div className="manage-stat-value" style={{ color: '#e2e8f0' }}>{byStatus.pending}</div>
            <div className="manage-stat-sub">Awaiting decision</div>
          </div>

          <div className="claude-card manage-stat-card">
            <div className="manage-stat-label">Not Shortlisted</div>
            <div className="manage-stat-value" style={{ color: '#fb923c' }}>{byStatus.not_shortlisted}</div>
            <div className="manage-stat-sub">Screened out</div>
          </div>

          <div className="claude-card manage-stat-card">
            <div className="manage-stat-label">Not Selected</div>
            <div className="manage-stat-value" style={{ color: '#f43f5e' }}>{byStatus.not_selected}</div>
            <div className="manage-stat-sub">Final round rejected</div>
          </div>
        </div>

        {/* Analytics & Breakdowns Section */}
        {stats && (stats.byDate.length > 0 || stats.breakdowns.length > 0) && (
          <div className="manage-analytics-grid">
            {/* Submissions Over Time */}
            {stats.byDate.length > 0 && (
              <div className="claude-card" style={{ padding: '1.35rem' }}>
                <div className="manage-panel-title">Daily Submissions</div>
                <div className="manage-bar-chart">
                  {stats.byDate.slice(-14).map((d) => {
                    const pct = Math.max(8, Math.round((d.count / maxDailyCount) * 100));
                    return (
                      <div key={d.date} className="manage-bar-col" title={`${d.date}: ${d.count} submissions`}>
                        <span className="manage-bar-count">{d.count}</span>
                        <div className="manage-bar-track">
                          <div className="manage-bar-fill" style={{ height: `${pct}%` }} />
                        </div>
                        <span className="manage-bar-date">{d.date.slice(5)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Dynamic Choice Question Breakdowns */}
            {stats.breakdowns.slice(0, 2).map((bd) => (
              <div key={bd.questionId} className="claude-card" style={{ padding: '1.35rem' }}>
                <div className="manage-panel-title" title={bd.title}>
                  {bd.title}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.85rem' }}>
                  {bd.items.slice(0, 6).map((item) => {
                    const pct = bd.totalResponses ? Math.round((item.count / bd.totalResponses) * 100) : 0;
                    return (
                      <div key={item.label}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.25rem', gap: '0.5rem' }}>
                          <span style={{ color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.label}
                          </span>
                          <span style={{ color: 'var(--accent-ice)', fontFamily: 'var(--font-mono)', flexShrink: 0 }}>
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div style={{ height: '6px', background: 'rgba(148, 163, 184, 0.14)', borderRadius: '999px', overflow: 'hidden' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, #38bdf8, #f43f5e)', borderRadius: '999px' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Filters & Candidate Table */}
        <div className="claude-card" style={{ padding: '1.35rem' }}>
          <div className="manage-toolbar">
            {/* Status Filter Tabs */}
            <div className="manage-filter-tabs">
              {[
                { key: 'all', label: `All (${stats?.total ?? submissions.length})` },
                { key: 'pending', label: `Pending (${byStatus.pending})` },
                { key: 'shortlisted', label: `Shortlisted (${byStatus.shortlisted})` },
                { key: 'not_shortlisted', label: `Not Shortlisted (${byStatus.not_shortlisted})` },
                { key: 'selected', label: `Selected (${byStatus.selected})` },
                { key: 'not_selected', label: `Not Selected (${byStatus.not_selected})` }
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`manage-tab-btn ${statusFilter === tab.key ? 'is-active' : ''}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search & Choice Filter */}
            <div className="manage-search-group">
              {primaryBreakdown && (
                <select
                  value={breakdownFilter}
                  onChange={(e) => setBreakdownFilter(e.target.value)}
                  className="manage-select"
                  aria-label={`Filter by ${primaryBreakdown.title}`}
                >
                  <option value="all">All {primaryBreakdown.title}</option>
                  {primaryBreakdown.items.map((item) => (
                    <option key={item.label} value={item.label}>
                      {item.label} ({item.count})
                    </option>
                  ))}
                </select>
              )}
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, email, roll no, answers..."
                className="manage-input manage-search-input"
              />
            </div>
          </div>

          {loading && submissions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-secondary)' }}>
              Fetching submissions from Tally API...
            </div>
          ) : filteredSubmissions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--text-muted)' }}>
              No submissions match your current filters.
            </div>
          ) : (
            <div className="manage-table-wrap">
              <table className="manage-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Contact / ID</th>
                    <th>Track / Details</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSubmissions.map((sub) => {
                    const meta = STATUS_META[sub.status] || STATUS_META.pending;
                    const busy = updatingId === sub.id;
                    return (
                      <tr key={sub.id}>
                        <td>
                          <button
                            type="button"
                            onClick={() => openCandidateModal(sub)}
                            className="manage-candidate-btn"
                          >
                            {sub.summary.name}
                          </button>
                          {sub.note && (
                            <div style={{ fontSize: '0.74rem', color: 'var(--accent-ice)', marginTop: '0.15rem' }}>
                              Note: {sub.note.length > 42 ? `${sub.note.slice(0, 42)}...` : sub.note}
                            </div>
                          )}
                        </td>
                        <td>
                          <div style={{ fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                            {sub.summary.email || '—'}
                          </div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                            {[sub.summary.rollNo, sub.summary.phone].filter(Boolean).join(' • ') || sub.id}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                            {sub.summary.domain || (sub.answers[0]?.value ? sub.answers[0].value : '—')}
                          </div>
                          {sub.summary.year && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {sub.summary.year}
                            </div>
                          )}
                        </td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {formatDateTime(sub.submittedAt)}
                        </td>
                        <td>
                          <span
                            className="manage-status-badge"
                            style={{
                              color: meta.color,
                              background: meta.bg,
                              borderColor: meta.border
                            }}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td>
                          <div className="manage-row-actions">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStatusChange(sub.id, 'shortlisted')}
                              className={`manage-act-btn is-shortlist ${sub.status === 'shortlisted' ? 'is-current' : ''}`}
                              title="Mark Shortlisted"
                            >
                              Shortlist
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStatusChange(sub.id, 'not_shortlisted')}
                              className={`manage-act-btn is-not-shortlist ${sub.status === 'not_shortlisted' ? 'is-current' : ''}`}
                              title="Mark Not Shortlisted"
                            >
                              Not Shortlist
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStatusChange(sub.id, 'selected')}
                              className={`manage-act-btn is-select ${sub.status === 'selected' ? 'is-current' : ''}`}
                              title="Mark Selected"
                            >
                              Select
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStatusChange(sub.id, 'not_selected')}
                              className={`manage-act-btn is-not-select ${sub.status === 'not_selected' ? 'is-current' : ''}`}
                              title="Mark Not Selected"
                            >
                              Not Select
                            </button>
                            <button
                              type="button"
                              onClick={() => openCandidateModal(sub)}
                              className="manage-act-btn"
                              title="View full application"
                            >
                              Details
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Candidate Detail Modal */}
      {activeCandidate &&
        ReactDOM.createPortal(
          <div className="manage-modal-backdrop" onClick={() => setActiveCandidate(null)}>
            <div
              className="claude-card manage-modal-card"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Candidate Details"
            >
              <div className="manage-modal-header">
                <div>
                  <div style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-ice)' }}>
                    Submission {activeCandidate.id} &bull; {formatDateTime(activeCandidate.submittedAt)}
                  </div>
                  <h2 className="font-serif" style={{ fontSize: '1.7rem', color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                    {activeCandidate.summary.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveCandidate(null)}
                  className="btn-outline btn-sm"
                >
                  Close
                </button>
              </div>

              {/* Status Controls */}
              <div style={{ marginBottom: '1.25rem', paddingBottom: '1.15rem', borderBottom: '1px solid rgba(186, 230, 253, 0.1)' }}>
                <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.55rem', textTransform: 'uppercase' }}>
                  Review Decision
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {Object.entries(STATUS_META).map(([key, meta]) => {
                    const active = activeCandidate.status === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={updatingId === activeCandidate.id}
                        onClick={() => handleStatusChange(activeCandidate.id, key)}
                        className="manage-decision-btn"
                        style={{
                          color: active ? '#040711' : meta.color,
                          background: active ? meta.color : meta.bg,
                          borderColor: meta.border,
                          fontWeight: active ? 700 : 500
                        }}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reviewer Note */}
              <div style={{ marginBottom: '1.5rem' }}>
                <label htmlFor="reviewer-note" style={{ display: 'block', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.45rem', textTransform: 'uppercase' }}>
                  Reviewer Note
                </label>
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <input
                    id="reviewer-note"
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Add interview feedback, panel notes, or remarks..."
                    className="manage-input"
                    style={{ flex: '1 1 240px' }}
                  />
                  <button
                    type="button"
                    disabled={savingNote}
                    onClick={handleSaveNote}
                    className="btn-white btn-sm"
                  >
                    {savingNote ? 'Saving...' : 'Save Note'}
                  </button>
                </div>
              </div>

              {/* All Tally Responses */}
              <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.65rem', textTransform: 'uppercase' }}>
                Tally Form Responses
              </div>
              <div className="manage-answers-list">
                {activeCandidate.answers.map((ans) => (
                  <div key={ans.questionId} className="manage-answer-item">
                    <div className="manage-answer-q">{ans.title}</div>
                    <div className="manage-answer-a">
                      {!ans.value ? (
                        <span style={{ color: 'var(--text-dim)' }}>No response</span>
                      ) : isUrl(ans.value) ? (
                        <a
                          href={ans.value.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: 'var(--accent-ice)', textDecoration: 'underline', wordBreak: 'break-all' }}
                        >
                          {ans.value.trim()}
                        </a>
                      ) : (
                        ans.value
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}
      {/* Cohort Settings & DB Modal */}
      {settingsOpen &&
        ReactDOM.createPortal(
          <div className="manage-modal-backdrop" onClick={() => setSettingsOpen(false)}>
            <div
              className="claude-card manage-modal-card"
              style={{ maxWidth: '540px' }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Cohort Settings"
            >
              <div className="manage-modal-header">
                <div>
                  <div style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-ice)' }}>
                    PORTAL CONFIGURATION
                  </div>
                  <h2 className="font-serif" style={{ fontSize: '1.6rem', color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                    Cohort &amp; Database Settings
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="btn-outline btn-sm"
                >
                  Close
                </button>
              </div>

              <form onSubmit={handleSaveCohortSettings} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label htmlFor="cfg-cohort-name" style={{ display: 'block', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                    Cohort / Hiring Name (e.g. Winter 2K27, Fall 2K27)
                  </label>
                  <input
                    id="cfg-cohort-name"
                    type="text"
                    value={cfgName}
                    onChange={(e) => setCfgName(e.target.value)}
                    className="manage-input"
                    style={{ width: '100%' }}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="cfg-tally-id" style={{ display: 'block', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                    Tally Form ID (from tally.so/embed/&lt;ID&gt;)
                  </label>
                  <input
                    id="cfg-tally-id"
                    type="text"
                    value={cfgFormId}
                    onChange={(e) => setCfgFormId(e.target.value)}
                    className="manage-input"
                    style={{ width: '100%', fontFamily: 'var(--font-mono)' }}
                    required
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                  <input
                    type="checkbox"
                    checked={cfgOpen}
                    onChange={(e) => setCfgOpen(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: '#38bdf8' }}
                  />
                  <span>Intakes Open (uncheck to close public portal)</span>
                </label>

                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                  <button type="submit" disabled={savingCfg} className="btn-white btn-sm">
                    {savingCfg ? 'Saving...' : 'Save Cohort Settings'}
                  </button>
                  <button type="button" disabled={savingCfg} onClick={handleResetCohortToEnv} className="btn-outline btn-sm">
                    Reset to Env Defaults
                  </button>
                </div>
              </form>

              <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid rgba(186, 230, 253, 0.1)' }}>
                <div style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                  MongoDB Connection &amp; Cache
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                  {dbInfo ? (
                    dbInfo.connected ? (
                      <span>Connected to <strong style={{ color: '#34d399' }}>{dbInfo.dbName || 'MongoDB'}</strong> ({dbInfo.host})</span>
                    ) : dbInfo.configured ? (
                      <span style={{ color: '#fda4af' }}>Configured but disconnected: {dbInfo.error || 'Unknown error'}</span>
                    ) : (
                      <span>MONGODB_URI not set (using temporary storage)</span>
                    )
                  ) : (
                    <span>Storage mode: {storageMode || 'checking...'}</span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={resettingDb}
                  onClick={handleResetDbCache}
                  className="btn-outline btn-sm"
                >
                  {resettingDb ? 'Reconnecting...' : 'Reconnect DB & Clear Cache'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </main>
  );
}

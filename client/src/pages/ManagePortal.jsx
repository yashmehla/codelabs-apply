import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import ReactDOM from 'react-dom';
import { DEFAULT_COHORT_CONFIG, slugifyCohort } from '../config/cohort';

const STORAGE_KEY = 'codelabs_manage_secret';

const STATUS_META = {
  pending: {
    label: 'Pending',
    color: '#94a3b8',
    bg: 'rgba(148, 163, 184, 0.1)',
    border: 'rgba(148, 163, 184, 0.25)'
  },
  shortlisted: {
    label: 'Shortlisted',
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.12)',
    border: 'rgba(56, 189, 248, 0.35)'
  },
  not_shortlisted: {
    label: 'Not Shortlisted',
    color: '#fb923c',
    bg: 'rgba(251, 146, 60, 0.12)',
    border: 'rgba(251, 146, 60, 0.32)'
  },
  selected: {
    label: 'Selected',
    color: '#34d399',
    bg: 'rgba(52, 211, 153, 0.14)',
    border: 'rgba(52, 211, 153, 0.38)'
  },
  not_selected: {
    label: 'Not Selected',
    color: '#f43f5e',
    bg: 'rgba(244, 63, 94, 0.12)',
    border: 'rgba(244, 63, 94, 0.34)'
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

function formatShortDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short'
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

  const [showAnalytics, setShowAnalytics] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [breakdownFilter, setBreakdownFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [toast, setToast] = useState(null);

  const [activeCandidate, setActiveCandidate] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const searchInputRef = useRef(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3200);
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
      setSelectedIds(new Set());
    } catch (err) {
      setFetchError(err.message || 'Unable to connect to management API.');
    } finally {
      setLoading(false);
    }
  }, [onConfigUpdated]);

  useEffect(() => {
    if (secretKey) {
      fetchData(secretKey);
    }
  }, [secretKey, fetchData]);

  // Global "/" shortcut to focus search when authed and no modal is open
  useEffect(() => {
    if (!isAuthed || activeCandidate || settingsOpen) return undefined;
    const onKey = (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isAuthed, activeCandidate, settingsOpen]);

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
    setSelectedIds(new Set());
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
      const data = await parseJsonSafe(res);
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

  const handleBulkStatus = async (newStatus) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBulkBusy(true);
    let updatedCount = 0;
    try {
      const results = await Promise.all(
        ids.map(async (submissionId) => {
          const res = await fetch('/api/manage/status', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'x-management-key': secretKey
            },
            body: JSON.stringify({ submissionId, status: newStatus })
          });
          const data = await parseJsonSafe(res);
          if (res.ok && data.success) {
            updatedCount += 1;
            return data.record;
          }
          return null;
        })
      );

      const map = new Map(results.filter(Boolean).map((r) => [r.submissionId, r]));
      setSubmissions((prev) => {
        const next = prev.map((s) => {
          const rec = map.get(s.id);
          return rec
            ? { ...s, status: rec.status, note: rec.note, updatedAt: rec.updatedAt }
            : s;
        });
        setStats((prevStats) =>
          prevStats ? { ...prevStats, byStatus: recomputeStatusCounts(next) } : prevStats
        );
        return next;
      });

      setSelectedIds(new Set());
      showToast('success', `Updated ${updatedCount} candidate${updatedCount === 1 ? '' : 's'} to ${STATUS_META[newStatus]?.label}`);
    } catch (err) {
      showToast('error', err.message || 'Bulk update encountered an error.');
    } finally {
      setBulkBusy(false);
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
      showToast('success', 'CSV exported.');
    } catch (err) {
      showToast('error', err.message || 'Unable to export CSV.');
    }
  };

  const primaryBreakdown = stats?.breakdowns?.[0] || null;

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = submissions.filter((sub) => {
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

    const sorted = [...list];
    if (sortBy === 'oldest') {
      sorted.sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt));
    } else if (sortBy === 'name') {
      sorted.sort((a, b) => a.summary.name.localeCompare(b.summary.name));
    } else if (sortBy === 'status') {
      sorted.sort((a, b) => a.status.localeCompare(b.status));
    } else {
      sorted.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    }
    return sorted;
  }, [submissions, statusFilter, breakdownFilter, primaryBreakdown, searchQuery, sortBy]);

  const openCandidateModal = useCallback((candidate) => {
    setActiveCandidate(candidate);
    setNoteDraft(candidate.note || '');
  }, []);

  const activeIndex = useMemo(() => {
    if (!activeCandidate) return -1;
    return filteredSubmissions.findIndex((s) => s.id === activeCandidate.id);
  }, [activeCandidate, filteredSubmissions]);

  const stepCandidate = useCallback(
    (delta) => {
      if (activeIndex < 0) return;
      const nextIdx = activeIndex + delta;
      if (nextIdx >= 0 && nextIdx < filteredSubmissions.length) {
        openCandidateModal(filteredSubmissions[nextIdx]);
      }
    },
    [activeIndex, filteredSubmissions, openCandidateModal]
  );

  // Lock scroll & handle Escape + Left/Right navigation in detail modal
  useEffect(() => {
    if (!activeCandidate) return undefined;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveCandidate(null);
      } else if (!['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
        if (e.key === 'ArrowRight') stepCandidate(1);
        else if (e.key === 'ArrowLeft') stepCandidate(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeCandidate, stepCandidate]);

  const toggleSelectAllFiltered = () => {
    if (filteredSubmissions.length === 0) return;
    const allSelected = filteredSubmissions.every((s) => selectedIds.has(s.id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredSubmissions.map((s) => s.id)));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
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
      <main className="section" style={{ minHeight: '76vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="container" style={{ maxWidth: '430px' }}>
          <div className="claude-card" style={{ padding: '2rem' }}>
            <div style={{ marginBottom: '1.35rem' }}>
              <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.72rem',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: 'var(--text-muted)'
              }}>
                CodeLABS &bull; {cohortConfig.cohortName}
              </div>
              <h1 className="font-serif" style={{ fontSize: '1.9rem', color: 'var(--text-primary)', marginTop: '0.25rem', lineHeight: 1.2 }}>
                Management <span className="serif-italic" style={{ color: 'var(--accent-red-bright)' }}>Portal</span>
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: '0.45rem' }}>
                Enter the management password to review applications and candidate selections.
              </p>
            </div>

            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div>
                <label htmlFor="manage-password" style={{ display: 'block', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                  Password
                </label>
                <input
                  id="manage-password"
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter management secret..."
                  className="manage-input"
                  style={{ width: '100%' }}
                  autoFocus
                />
              </div>

              {(authError || fetchError) && (
                <div className="manage-alert-error">
                  {authError || fetchError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading || loading}
                className="manage-btn-primary"
                style={{ width: '100%', padding: '0.68rem 1rem', justifyContent: 'center' }}
              >
                {authLoading ? 'Verifying...' : loading ? 'Loading Portal...' : 'Unlock Portal'}
              </button>
            </form>
          </div>
        </div>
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
  const allFilteredSelected =
    filteredSubmissions.length > 0 && filteredSubmissions.every((s) => selectedIds.has(s.id));

  return (
    <main className="section manage-main">
      <div className="container">
        {toast && (
          <div className={`manage-toast ${toast.type === 'error' ? 'is-error' : 'is-success'}`}>
            {toast.message}
          </div>
        )}

        {/* Header Row */}
        <div className="manage-header-row">
          <div>
            <div className="manage-meta-row">
              <span className="manage-meta-tag">
                Form {formId || cohortConfig.tallyFormId}
              </span>
              {storageMode && (
                <span
                  className={`manage-meta-tag ${storageMode === 'mongodb' ? 'is-ok' : 'is-warn'}`}
                  title={storageMode === 'mongodb' ? 'Statuses persisted in MongoDB' : 'Temporary storage; set MONGODB_URI for permanent cloud persistence'}
                >
                  {storageMode === 'mongodb' ? 'MongoDB Synced' : 'Temp Storage'}
                </span>
              )}
              <span className="manage-meta-tag">
                {cohortConfig.intakesOpen ? 'Intakes Open' : 'Intakes Closed'}
              </span>
            </div>
            <h1 className="font-serif manage-page-title">
              {cohortConfig.cohortName} <span className="serif-italic" style={{ color: 'var(--accent-red-bright)' }}>Applicants</span>
            </h1>
          </div>

          <div className="manage-header-actions">
            <button
              type="button"
              onClick={() => setShowAnalytics((v) => !v)}
              className={`manage-btn ${showAnalytics ? 'is-active' : ''}`}
            >
              {showAnalytics ? 'Hide Stats' : 'Analytics'}
            </button>
            <button
              type="button"
              onClick={openSettingsModal}
              className="manage-btn"
            >
              Cohort Settings
            </button>
            <button
              type="button"
              onClick={() => fetchData(secretKey)}
              disabled={loading}
              className="manage-btn"
            >
              {loading ? 'Syncing...' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={submissions.length === 0}
              className="manage-btn-primary"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="manage-btn is-danger"
            >
              Lock
            </button>
          </div>
        </div>

        {/* Error Banner */}
        {fetchError && (
          <div className="manage-alert-error" style={{ marginBottom: '1rem' }}>
            <strong>Could not load submissions:</strong> {fetchError}
          </div>
        )}

        {/* Compact Interactive KPI Strip (click any metric to filter) */}
        <div className="manage-kpi-strip">
          {[
            { key: 'all', label: 'Total', value: stats?.total ?? 0, sub: `${stats?.completed ?? 0} complete`, color: 'var(--text-primary)' },
            { key: 'pending', label: 'Pending', value: byStatus.pending, sub: 'Awaiting review', color: '#cbd5e1' },
            { key: 'shortlisted', label: 'Shortlisted', value: byStatus.shortlisted, sub: stats?.total ? `${Math.round((byStatus.shortlisted / stats.total) * 100)}%` : '0%', color: '#38bdf8' },
            { key: 'not_shortlisted', label: 'Not Shortlisted', value: byStatus.not_shortlisted, sub: 'Screened out', color: '#fb923c' },
            { key: 'selected', label: 'Selected', value: byStatus.selected, sub: stats?.total ? `${Math.round((byStatus.selected / stats.total) * 100)}%` : '0%', color: '#34d399' },
            { key: 'not_selected', label: 'Not Selected', value: byStatus.not_selected, sub: 'Final rejected', color: '#f43f5e' }
          ].map((kpi) => (
            <button
              key={kpi.key}
              type="button"
              onClick={() => setStatusFilter(kpi.key)}
              className={`manage-kpi-cell ${statusFilter === kpi.key ? 'is-selected' : ''}`}
            >
              <span className="manage-kpi-label">{kpi.label}</span>
              <span className="manage-kpi-value" style={{ color: kpi.color }}>{kpi.value}</span>
              <span className="manage-kpi-sub">{kpi.sub}</span>
            </button>
          ))}
        </div>

        {/* Collapsible Analytics Panel */}
        {showAnalytics && stats && (stats.byDate.length > 0 || stats.breakdowns.length > 0) && (
          <div className="manage-analytics-grid">
            {stats.byDate.length > 0 && (
              <div className="claude-card manage-panel">
                <div className="manage-panel-title">Submissions by Day</div>
                <div className="manage-bar-chart">
                  {stats.byDate.slice(-14).map((d) => {
                    const pct = Math.max(8, Math.round((d.count / maxDailyCount) * 100));
                    return (
                      <div key={d.date} className="manage-bar-col" title={`${d.date}: ${d.count}`}>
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

            {stats.breakdowns.slice(0, 2).map((bd) => (
              <div key={bd.questionId} className="claude-card manage-panel">
                <div className="manage-panel-title" title={bd.title}>
                  {bd.title}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.8rem' }}>
                  {bd.items.slice(0, 6).map((item) => {
                    const pct = bd.totalResponses ? Math.round((item.count / bd.totalResponses) * 100) : 0;
                    return (
                      <div key={item.label}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '0.2rem', gap: '0.5rem' }}>
                          <span style={{ color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.label}
                          </span>
                          <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div style={{ height: '5px', background: 'rgba(148, 163, 184, 0.14)', borderRadius: '3px', overflow: 'hidden' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: '#38bdf8', borderRadius: '3px' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Workspace Card */}
        <div className="claude-card manage-workspace-card">
          {/* Toolbar */}
          <div className="manage-toolbar">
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
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="manage-select"
                aria-label="Sort submissions"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="name">Name (A–Z)</option>
                <option value="status">Status</option>
              </select>
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search (press /)..."
                className="manage-input manage-search-input"
              />
            </div>
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.size > 0 && (
            <div className="manage-bulk-bar">
              <span className="manage-bulk-count">
                {selectedIds.size} selected
              </span>
              <div className="manage-bulk-actions">
                <button type="button" disabled={bulkBusy} onClick={() => handleBulkStatus('shortlisted')} className="manage-act-btn is-shortlist">
                  Shortlist
                </button>
                <button type="button" disabled={bulkBusy} onClick={() => handleBulkStatus('not_shortlisted')} className="manage-act-btn is-not-shortlist">
                  Not Shortlist
                </button>
                <button type="button" disabled={bulkBusy} onClick={() => handleBulkStatus('selected')} className="manage-act-btn is-select">
                  Select
                </button>
                <button type="button" disabled={bulkBusy} onClick={() => handleBulkStatus('not_selected')} className="manage-act-btn is-not-select">
                  Not Select
                </button>
                <button type="button" disabled={bulkBusy} onClick={() => handleBulkStatus('pending')} className="manage-act-btn">
                  Reset Pending
                </button>
                <button type="button" onClick={() => setSelectedIds(new Set())} className="manage-act-btn">
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Content */}
          {loading && submissions.length === 0 ? (
            <div className="manage-empty-state">
              Fetching submissions from Tally API...
            </div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="manage-empty-state">
              No submissions match your current filters.
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="manage-table-wrap manage-desktop-only">
                <table className="manage-table">
                  <thead>
                    <tr>
                      <th style={{ width: '36px' }}>
                        <input
                          type="checkbox"
                          checked={allFilteredSelected}
                          onChange={toggleSelectAllFiltered}
                          aria-label="Select all visible candidates"
                          className="manage-checkbox"
                        />
                      </th>
                      <th>Candidate</th>
                      <th>Contact / ID</th>
                      <th>Track / Info</th>
                      <th>Submitted</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Decision</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSubmissions.map((sub) => {
                      const meta = STATUS_META[sub.status] || STATUS_META.pending;
                      const busy = updatingId === sub.id || bulkBusy;
                      const checked = selectedIds.has(sub.id);
                      return (
                        <tr key={sub.id} className={checked ? 'is-checked' : ''}>
                          <td>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelectOne(sub.id)}
                              aria-label={`Select ${sub.summary.name}`}
                              className="manage-checkbox"
                            />
                          </td>
                          <td>
                            <button
                              type="button"
                              onClick={() => openCandidateModal(sub)}
                              className="manage-candidate-btn"
                            >
                              {sub.summary.name}
                            </button>
                            {sub.note && (
                              <div className="manage-row-note">
                                {sub.note.length > 44 ? `${sub.note.slice(0, 44)}...` : sub.note}
                              </div>
                            )}
                          </td>
                          <td>
                            <div style={{ fontSize: '0.83rem', color: 'var(--text-primary)' }}>
                              {sub.summary.email || '—'}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                              {[sub.summary.rollNo, sub.summary.phone].filter(Boolean).join(' • ') || sub.id}
                            </div>
                          </td>
                          <td>
                            <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                              {sub.summary.domain || (sub.answers[0]?.value ? sub.answers[0].value : '—')}
                            </div>
                            {sub.summary.year && (
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                {sub.summary.year}
                              </div>
                            )}
                          </td>
                          <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                            {formatShortDate(sub.submittedAt)}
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
                              >
                                Shortlist
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleStatusChange(sub.id, 'not_shortlisted')}
                                className={`manage-act-btn is-not-shortlist ${sub.status === 'not_shortlisted' ? 'is-current' : ''}`}
                              >
                                Not Shortlist
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleStatusChange(sub.id, 'selected')}
                                className={`manage-act-btn is-select ${sub.status === 'selected' ? 'is-current' : ''}`}
                              >
                                Select
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleStatusChange(sub.id, 'not_selected')}
                                className={`manage-act-btn is-not-select ${sub.status === 'not_selected' ? 'is-current' : ''}`}
                              >
                                Not Select
                              </button>
                              <button
                                type="button"
                                onClick={() => openCandidateModal(sub)}
                                className="manage-act-btn"
                              >
                                View
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List (replaces cramped horizontal table on mobile) */}
              <div className="manage-mobile-list manage-mobile-only">
                <div className="manage-mobile-select-all">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAllFiltered}
                      className="manage-checkbox"
                    />
                    <span>Select all ({filteredSubmissions.length})</span>
                  </label>
                </div>

                {filteredSubmissions.map((sub) => {
                  const meta = STATUS_META[sub.status] || STATUS_META.pending;
                  const busy = updatingId === sub.id || bulkBusy;
                  const checked = selectedIds.has(sub.id);
                  return (
                    <div key={sub.id} className={`manage-mobile-card ${checked ? 'is-checked' : ''}`}>
                      <div className="manage-mobile-card-top">
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', minWidth: 0 }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelectOne(sub.id)}
                            className="manage-checkbox"
                            style={{ marginTop: '3px' }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <button
                              type="button"
                              onClick={() => openCandidateModal(sub)}
                              className="manage-candidate-btn"
                            >
                              {sub.summary.name}
                            </button>
                            <div className="manage-mobile-sub">
                              {sub.summary.email || sub.id}
                            </div>
                          </div>
                        </div>
                        <span
                          className="manage-status-badge"
                          style={{
                            color: meta.color,
                            background: meta.bg,
                            borderColor: meta.border,
                            flexShrink: 0
                          }}
                        >
                          {meta.label}
                        </span>
                      </div>

                      <div className="manage-mobile-meta">
                        <span>{sub.summary.domain || sub.answers[0]?.value || '—'}</span>
                        <span>&bull;</span>
                        <span>{formatShortDate(sub.submittedAt)}</span>
                      </div>

                      {sub.note && (
                        <div className="manage-row-note" style={{ marginBottom: '0.6rem' }}>
                          Note: {sub.note}
                        </div>
                      )}

                      <div className="manage-mobile-actions">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusChange(sub.id, 'shortlisted')}
                          className={`manage-act-btn is-shortlist ${sub.status === 'shortlisted' ? 'is-current' : ''}`}
                        >
                          Shortlist
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusChange(sub.id, 'not_shortlisted')}
                          className={`manage-act-btn is-not-shortlist ${sub.status === 'not_shortlisted' ? 'is-current' : ''}`}
                        >
                          Not Shortlist
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusChange(sub.id, 'selected')}
                          className={`manage-act-btn is-select ${sub.status === 'selected' ? 'is-current' : ''}`}
                        >
                          Select
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusChange(sub.id, 'not_selected')}
                          className={`manage-act-btn is-not-select ${sub.status === 'not_selected' ? 'is-current' : ''}`}
                        >
                          Not Select
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => openCandidateModal(sub)}
                        className="manage-btn"
                        style={{ width: '100%', justifyContent: 'center', marginTop: '0.45rem' }}
                      >
                        View Full Application
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Candidate Detail Modal with Prev/Next Fast Review */}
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
                  <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                    {activeIndex >= 0 ? `${activeIndex + 1} / ${filteredSubmissions.length} • ` : ''}
                    ID {activeCandidate.id} &bull; {formatDateTime(activeCandidate.submittedAt)}
                  </div>
                  <h2 className="font-serif" style={{ fontSize: '1.6rem', color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                    {activeCandidate.summary.name}
                  </h2>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                  <button
                    type="button"
                    disabled={activeIndex <= 0}
                    onClick={() => stepCandidate(-1)}
                    className="manage-btn"
                    title="Previous candidate (Left Arrow)"
                  >
                    &larr;
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex < 0 || activeIndex >= filteredSubmissions.length - 1}
                    onClick={() => stepCandidate(1)}
                    className="manage-btn"
                    title="Next candidate (Right Arrow)"
                  >
                    &rarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveCandidate(null)}
                    className="manage-btn"
                  >
                    Close
                  </button>
                </div>
              </div>

              {/* Status Controls */}
              <div style={{ marginBottom: '1.15rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(186, 230, 253, 0.1)' }}>
                <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                  Review Decision
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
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
              <div style={{ marginBottom: '1.35rem' }}>
                <label htmlFor="reviewer-note" style={{ display: 'block', fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                  Reviewer Note
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input
                    id="reviewer-note"
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Add interview feedback or remarks..."
                    className="manage-input"
                    style={{ flex: '1 1 220px' }}
                  />
                  <button
                    type="button"
                    disabled={savingNote}
                    onClick={handleSaveNote}
                    className="manage-btn-primary"
                  >
                    {savingNote ? 'Saving...' : 'Save Note'}
                  </button>
                </div>
              </div>

              {/* All Tally Responses */}
              <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.55rem', textTransform: 'uppercase' }}>
                Responses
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
              style={{ maxWidth: '520px' }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Cohort Settings"
            >
              <div className="manage-modal-header">
                <div>
                  <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                    PORTAL CONFIGURATION
                  </div>
                  <h2 className="font-serif" style={{ fontSize: '1.55rem', color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                    Cohort &amp; Database Settings
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="manage-btn"
                >
                  Close
                </button>
              </div>

              <form onSubmit={handleSaveCohortSettings} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
                <div>
                  <label htmlFor="cfg-cohort-name" style={{ display: 'block', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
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
                  <label htmlFor="cfg-tally-id" style={{ display: 'block', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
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

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', cursor: 'pointer', fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                  <input
                    type="checkbox"
                    checked={cfgOpen}
                    onChange={(e) => setCfgOpen(e.target.checked)}
                    className="manage-checkbox"
                  />
                  <span>Intakes Open (uncheck to close public portal)</span>
                </label>

                <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', marginTop: '0.2rem' }}>
                  <button type="submit" disabled={savingCfg} className="manage-btn-primary">
                    {savingCfg ? 'Saving...' : 'Save Settings'}
                  </button>
                  <button type="button" disabled={savingCfg} onClick={handleResetCohortToEnv} className="manage-btn">
                    Reset to Env Defaults
                  </button>
                </div>
              </form>

              <div style={{ marginTop: '1.35rem', paddingTop: '1.1rem', borderTop: '1px solid rgba(186, 230, 253, 0.1)' }}>
                <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.45rem', textTransform: 'uppercase' }}>
                  MongoDB Connection &amp; Cache
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.7rem' }}>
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
                  className="manage-btn"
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
